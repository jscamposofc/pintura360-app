import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/env";

// Content-Security-Policy — só os domínios que o site realmente usa:
//   script-src:  o próprio site + Google Tag Manager/Analytics (via nonce,
//                em vez de 'unsafe-inline', para o script de arranque que o
//                componente <GoogleTagManager> injeta).
//   style-src:   'unsafe-inline' é necessário — o site usa muitos
//                style={{...}} do React, que compilam para atributos style=
//                inline; não há forma de os assinar com nonce sem reescrever
//                todo o CSS do projeto. Risco aceite (CSS não executa JS).
//   img-src:     o próprio site + Supabase Storage (fotografias dos pedidos,
//                servidas por URLs assinadas).
//   connect-src: o próprio site + Supabase (upload direto do browser) +
//                domínios do Google Analytics/Tag Manager.
// O checkout da Stripe/Klarna não precisa de domínio nenhum aqui: o
// pagamento é feito por redirecionamento de página inteira para
// checkout.stripe.com, nunca embutido nem chamado via fetch do browser.
function construirCSP(nonce: string): string {
  // 'unsafe-eval' só fora de produção: o modo de desenvolvimento do Next
  // (HMR, reconstrução de call-stacks) usa eval() para depuração; em
  // produção o React nunca usa eval() e este bloco não entra na CSP.
  const scriptDev = process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'";
  return [
    `default-src 'self'`,
    // https://challenges.cloudflare.com: script do widget Turnstile (captcha
    // do login/registo).
    `script-src 'self' 'nonce-${nonce}'${scriptDev} https://www.googletagmanager.com https://challenges.cloudflare.com`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
    `font-src 'self' https://fonts.gstatic.com`,
    `img-src 'self' data: ${SUPABASE_URL}`,
    // GA4 envia dados por subdomínios regionais (ex.: region1.google-analytics.com)
    // consoante a localização do visitante — por isso o domínio com asterisco.
    `connect-src 'self' ${SUPABASE_URL} https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com`,
    // O desafio do Turnstile corre dentro de um iframe da Cloudflare.
    `frame-src https://challenges.cloudflare.com`,
    `frame-ancestors 'self'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `object-src 'none'`,
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  // Nonce por pedido para a CSP acima — gerado uma vez por pedido e
  // propagado tanto nos cabeçalhos do pedido (para o layout o ler via
  // headers() e passá-lo ao GoogleTagManager) como na própria CSP da resposta.
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = construirCSP(nonce);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);

  // "/profissionais.html" era a listagem pública de profissionais do site
  // antigo; não existe equivalente no site atual (hoje é a Pintura360 que
  // atribui o profissional ao pedido). 410 Gone diz ao Google que foi
  // removida de propósito, para sair do índice mais depressa do que um 404
  // normal (que o Google trata como possivelmente temporário).
  if (request.nextUrl.pathname === "/profissionais.html") {
    return new NextResponse("Esta página foi removida.", {
      status: 410,
      headers: { "Content-Security-Policy": csp, "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  let response = NextResponse.next({ request: { headers: requestHeaders } });

  const supabase = createServerClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request: { headers: requestHeaders } });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const publicoAdmin = ["/admin/login", "/admin/setup"];
  const isAdminArea = request.nextUrl.pathname.startsWith("/admin") &&
    !publicoAdmin.includes(request.nextUrl.pathname);

  // Painel: exige sessão; as funções de cada pessoa são verificadas em cada página/ação.
  if (isAdminArea && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    const redirect = NextResponse.redirect(url);
    redirect.headers.set("Content-Security-Policy", csp);
    return redirect;
  }

  // 2FA obrigatório no painel: toda a área /admin (exceto login/setup e as
  // próprias páginas de MFA, para não criar um ciclo de redirecionamentos)
  // exige sessão AAL2. getAuthenticatorAssuranceLevel() lê isto dos claims
  // da própria sessão (sem pedido à rede) — currentLevel/nextLevel diferentes
  // decidem se falta registar um fator (nextLevel nunca sobe de aal1) ou só
  // verificar um código (já tem fator, falta subir a aal2 nesta sessão).
  if (isAdminArea && user && !request.nextUrl.pathname.startsWith("/admin/mfa/")) {
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal && aal.currentLevel !== "aal2") {
      const url = request.nextUrl.clone();
      url.pathname = aal.nextLevel === "aal2" ? "/admin/mfa/verificar" : "/admin/mfa/configurar";
      const redirect = NextResponse.redirect(url);
      redirect.headers.set("Content-Security-Policy", csp);
      return redirect;
    }
  }

  // Áreas de cliente e de parceiro: exigem sessão iniciada.
  const path = request.nextUrl.pathname;
  const areaConta = path.startsWith("/cliente") ? "cliente" : path.startsWith("/parceiro") ? "profissional" : null;
  if (areaConta && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    url.search = `?tipo=${areaConta}`;
    const redirect = NextResponse.redirect(url);
    redirect.headers.set("Content-Security-Policy", csp);
    return redirect;
  }

  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png).*)"],
};
