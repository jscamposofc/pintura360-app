"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSessionClient } from "@/lib/supabase/server";
import { getMembro, primeiraPagina } from "@/lib/membro";

export type EnrolamentoMFA =
  | { ok: true; factorId: string; qrCode: string; segredo: string }
  | { ok: false; erro: string };

// Passo 1 do registo: gera um novo fator TOTP (QR code + segredo). Só fica
// ativo depois de confirmarEnrolamentoMFA() validar um código.
export async function iniciarEnrolamentoMFA(): Promise<EnrolamentoMFA> {
  const membro = await getMembro();
  if (!membro) redirect("/admin/login");

  const supabase = await createSessionClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const jaTemAtivo = factors?.totp?.some((f) => f.status === "verified");
  if (jaTemAtivo) {
    return { ok: false, erro: "Já tem um autenticador ativo. Remova-o primeiro para registar outro." };
  }

  // Limpa tentativas de registo anteriores nunca confirmadas (ex.: a pessoa
  // começou o registo, não chegou a validar o código, e tenta de novo) —
  // senão o enroll() seguinte falha por já existir um fator com este nome.
  const pendentes = factors?.all?.filter((f) => f.factor_type === "totp" && f.status === "unverified") ?? [];
  for (const f of pendentes) {
    await supabase.auth.mfa.unenroll({ factorId: f.id });
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Autenticador",
  });
  if (error || !data) {
    console.error("iniciarEnrolamentoMFA", error?.name, error?.message);
    return { ok: false, erro: "Não foi possível iniciar o registo. Tente novamente." };
  }
  return { ok: true, factorId: data.id, qrCode: data.totp.qr_code, segredo: data.totp.secret };
}

export type ResultadoMFA = { ok: true } | { ok: false; erro: string };

// Passo 2 do registo: confirma com um código válido da app autenticadora —
// só depois disto o fator passa a "verified" e a sessão atual sobe a AAL2.
export async function confirmarEnrolamentoMFA(factorId: string, codigo: string): Promise<ResultadoMFA> {
  const membro = await getMembro();
  if (!membro) redirect("/admin/login");

  const supabase = await createSessionClient();
  const { data: challenge, error: errC } = await supabase.auth.mfa.challenge({ factorId });
  if (errC || !challenge) {
    return { ok: false, erro: "Não foi possível validar o código. Tente novamente." };
  }
  const { error: errV } = await supabase.auth.mfa.verify({
    factorId,
    challengeId: challenge.id,
    code: codigo.trim(),
  });
  if (errV) return { ok: false, erro: "Código inválido. Tente novamente." };

  revalidatePath("/admin/conta");
  return { ok: true };
}

// Remover/substituir o fator exige confirmar primeiro um código válido —
// impede que uma sessão roubada desative o MFA sem o autenticador em mãos.
export async function removerFatorMFA(factorId: string, codigo: string): Promise<ResultadoMFA> {
  const membro = await getMembro();
  if (!membro) redirect("/admin/login");

  const supabase = await createSessionClient();
  const { data: challenge, error: errC } = await supabase.auth.mfa.challenge({ factorId });
  if (errC || !challenge) {
    return { ok: false, erro: "Não foi possível validar o código. Tente novamente." };
  }
  const { error: errV } = await supabase.auth.mfa.verify({
    factorId,
    challengeId: challenge.id,
    code: codigo.trim(),
  });
  if (errV) return { ok: false, erro: "Código inválido." };

  const { error: errU } = await supabase.auth.mfa.unenroll({ factorId });
  if (errU) return { ok: false, erro: "Não foi possível remover o autenticador. Tente novamente." };

  revalidatePath("/admin/conta");
  return { ok: true };
}

// Verificação do código após o login (sessão AAL1 -> AAL2). Form action
// clássica (redireciona), usada em /admin/mfa/verificar.
export async function verificarCodigoMFA(formData: FormData) {
  const membro = await getMembro();
  if (!membro) redirect("/admin/login");
  const codigo = String(formData.get("codigo") ?? "").trim();

  const supabase = await createSessionClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp?.find((f) => f.status === "verified");
  if (!factor) redirect("/admin/mfa/configurar");

  const { data: challenge, error: errC } = await supabase.auth.mfa.challenge({ factorId: factor.id });
  if (errC || !challenge) redirect("/admin/mfa/verificar?erro=falha");

  const { error: errV } = await supabase.auth.mfa.verify({
    factorId: factor.id,
    challengeId: challenge.id,
    code: codigo,
  });
  if (errV) redirect("/admin/mfa/verificar?erro=codigo");

  redirect(primeiraPagina(membro));
}
