"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { createSessionClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMembro, primeiraPagina } from "@/lib/membro";
import { ehErroCaptcha } from "@/lib/turnstile";
import { registarTentativaFalhada } from "@/lib/actions/login-alertas";

// Limite de tentativas para /admin/setup: no máx. 5 tentativas erradas de
// token por IP a cada 15 minutos. Ver criarContaAdmin() mais abaixo.
const JANELA_LIMITE_MS = 15 * 60 * 1000;
const MAX_TENTATIVAS = 5;

export async function loginAdmin(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const captchaToken = String(formData.get("cf-turnstile-response") ?? "");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "desconhecido";

  const supabase = await createSessionClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
    options: { captchaToken },
  });
  if (error) {
    console.error("loginAdmin", error.name, error.status, error.message);
    after(() => registarTentativaFalhada({ email, ip }));
    if (ehErroCaptcha(error)) redirect("/admin/login?erro=captcha");
    redirect(error.status ? "/admin/login?erro=1" : "/admin/login?erro=ligacao");
  }

  const membro = await getMembro();
  if (!membro) {
    await supabase.auth.signOut();
    redirect("/admin/login?erro=acesso");
  }
  redirect(primeiraPagina(membro));
}

export async function logoutAdmin() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// Conta do proprietário (ADMIN_EMAIL): cria-a ou define uma nova palavra-passe.
// Protegido pelo token secreto ADMIN_SETUP_TOKEN (variável de ambiente no Vercel).
export async function criarContaAdmin(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const listaIps = (await headers()).get("x-forwarded-for") ?? "";
  const ip = listaIps.split(",")[0]?.trim() || "desconhecido";
  const chave = `admin_setup:${ip}`;

  const admin = createAdminClient();
  const agora = new Date();
  const { data: limite } = await admin
    .from("rate_limit_tentativas")
    .select("tentativas, atualizado_em")
    .eq("chave", chave)
    .maybeSingle();

  const dentroDaJanela =
    !!limite && agora.getTime() - new Date(limite.atualizado_em).getTime() < JANELA_LIMITE_MS;

  // Já esgotou as tentativas nesta janela de 15 minutos: bloqueia antes de
  // sequer olhar para o token.
  if (limite && dentroDaJanela && limite.tentativas >= MAX_TENTATIVAS) {
    redirect("/admin/setup?erro=bloqueado");
  }

  if (!process.env.ADMIN_SETUP_TOKEN || token !== process.env.ADMIN_SETUP_TOKEN) {
    if (limite && dentroDaJanela) {
      await admin
        .from("rate_limit_tentativas")
        .update({ tentativas: limite.tentativas + 1, atualizado_em: agora.toISOString() })
        .eq("chave", chave);
    } else {
      // Primeira tentativa errada desta janela (ou a janela anterior já
      // passou): começa a contagem do zero.
      await admin
        .from("rate_limit_tentativas")
        .upsert(
          { chave, tentativas: 1, primeira_tentativa: agora.toISOString(), atualizado_em: agora.toISOString() },
          { onConflict: "chave" }
        );
    }
    redirect("/admin/setup?erro=token");
  }

  // Token correto: limpa o contador de tentativas deste IP.
  await admin.from("rate_limit_tentativas").delete().eq("chave", chave);

  if (email !== (process.env.ADMIN_EMAIL ?? "").toLowerCase()) {
    redirect("/admin/setup?erro=email");
  }
  if (password.length < 12) {
    redirect("/admin/setup?erro=curta");
  }

  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (!error) redirect("/admin/login?criado=1");

  // Já existe: redefine a palavra-passe.
  if (/already|registered|exists/i.test(error.message)) {
    for (let page = 1; page <= 20; page++) {
      const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      const user = data?.users.find((u) => u.email?.toLowerCase() === email);
      if (user) {
        const { error: upd } = await admin.auth.admin.updateUserById(user.id, { password });
        redirect(upd ? "/admin/setup?erro=falha" : "/admin/login?redefinida=1");
      }
      if (!data || data.users.length < 200) break;
    }
  }
  redirect("/admin/setup?erro=falha");
}

// Qualquer membro da equipa: alterar a própria palavra-passe (com sessão iniciada).
export async function alterarMinhaPalavraPasse(formData: FormData) {
  const membro = await getMembro();
  if (!membro) redirect("/admin/login");
  const nova = String(formData.get("nova") ?? "");
  const confirmar = String(formData.get("confirmar") ?? "");
  if (nova.length < 10) redirect("/admin/conta?erro=curta");
  if (nova !== confirmar) redirect("/admin/conta?erro=diferente");
  const supabase = await createSessionClient();
  const { error } = await supabase.auth.updateUser({ password: nova });
  redirect(error ? "/admin/conta?erro=falha" : "/admin/conta?ok=1");
}
