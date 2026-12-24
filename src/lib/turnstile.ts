import "server-only";

// Site key pública: NEXT_PUBLIC_TURNSTILE_SITE_KEY (lida no componente
// cliente). Secret key: TURNSTILE_SECRET_KEY, só usada aqui.
//
// Duas formas de verificação, conforme o caminho de autenticação:
//  - signInWithPassword / resetPasswordForEmail (entrar.ts, auth.ts): usam o
//    cliente com a chave anon — a verificação faz-se passando o token em
//    options.captchaToken; é o Supabase que valida (depois de "Enable
//    Captcha protection" estar ligado no painel, com a secret key lá
//    configurada). Não chamamos a Cloudflare nós próprios nesse caso.
//  - criarConta (signup): usa auth.admin.createUser (chave service_role),
//    que ignora sempre a proteção de captcha do Supabase (é uma API
//    privilegiada). Por isso, só aqui, verificamos o token nós mesmos
//    contra a Cloudflare antes de criar a conta.
export async function verificarTurnstile(token: string, ip: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  // Sem secret key configurada: captcha ainda não foi ativado nesta conta —
  // degradação segura, deixa passar como antes de existir este código.
  if (!secret) return true;
  if (!token) return false;

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set("remoteip", ip);
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
    });
    const data = (await r.json()) as { success?: boolean };
    return data?.success === true;
  } catch (err) {
    console.error("verificarTurnstile: falha ao contactar a Cloudflare", err);
    // Secret key configurada mas a verificação não correu: por segurança,
    // trata como falha em vez de deixar passar sem confirmação nenhuma.
    return false;
  }
}

// Deteta se um erro devolvido pelo Supabase Auth foi rejeição de captcha
// (signInWithPassword / resetPasswordForEmail, com "Enable Captcha
// protection" já ligado no painel). O código exato varia um pouco consoante
// a versão do SDK, por isso verificamos tanto `code` como `message`.
export function ehErroCaptcha(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const code = (error as { code?: string }).code ?? "";
  return /captcha/i.test(code) || /captcha/i.test(error.message ?? "");
}
