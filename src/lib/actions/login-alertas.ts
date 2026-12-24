import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { alertarLoginsFalhados } from "@/lib/email";

const JANELA_LIMITE_MS = 15 * 60 * 1000;
const JANELA_MINUTOS = 15;
const LIMIAR_NORMAL = 10;
const LIMIAR_ADMIN = 5;
const COOLDOWN_ALERTA_MS = 60 * 60 * 1000; // no máx. 1 alerta por chave por hora

// Reutiliza a tabela rate_limit_tentativas (já existente, RLS sem políticas
// — só o service_role escreve) com o mesmo padrão de "chave" + janela de
// tempo já usado em criarContaAdmin(). Duas chaves por tentativa (email e
// IP), para apanhar tanto um alvo específico como um IP a tentar várias
// contas. Nunca grava a palavra-passe tentada.
async function incrementarContador(
  admin: ReturnType<typeof createAdminClient>,
  chave: string,
  agora: Date
): Promise<number> {
  const { data: atual } = await admin
    .from("rate_limit_tentativas")
    .select("tentativas, atualizado_em")
    .eq("chave", chave)
    .maybeSingle();

  const dentroDaJanela =
    !!atual && agora.getTime() - new Date(atual.atualizado_em).getTime() < JANELA_LIMITE_MS;

  if (atual && dentroDaJanela) {
    const tentativas = atual.tentativas + 1;
    await admin
      .from("rate_limit_tentativas")
      .update({ tentativas, atualizado_em: agora.toISOString() })
      .eq("chave", chave);
    return tentativas;
  }

  await admin
    .from("rate_limit_tentativas")
    .upsert(
      { chave, tentativas: 1, primeira_tentativa: agora.toISOString(), atualizado_em: agora.toISOString() },
      { onConflict: "chave" }
    );
  return 1;
}

async function podeAlertar(admin: ReturnType<typeof createAdminClient>, chaveAlerta: string, agora: Date): Promise<boolean> {
  const { data } = await admin
    .from("rate_limit_tentativas")
    .select("atualizado_em")
    .eq("chave", chaveAlerta)
    .maybeSingle();
  if (data && agora.getTime() - new Date(data.atualizado_em).getTime() < COOLDOWN_ALERTA_MS) {
    return false;
  }
  await admin
    .from("rate_limit_tentativas")
    .upsert(
      { chave: chaveAlerta, tentativas: 1, primeira_tentativa: agora.toISOString(), atualizado_em: agora.toISOString() },
      { onConflict: "chave" }
    );
  return true;
}

async function ehContaAdmin(admin: ReturnType<typeof createAdminClient>, email: string): Promise<boolean> {
  if (email === (process.env.ADMIN_EMAIL ?? "").toLowerCase()) return true;
  const { data } = await admin.from("equipa").select("email").eq("email", email).eq("ativo", true).maybeSingle();
  return !!data;
}

// Chamado depois de qualquer signInWithPassword falhado (cliente, parceiro
// ou admin/equipa). Nunca deve bloquear nem atrasar o login — qualquer
// falha aqui fica só no log do servidor.
export async function registarTentativaFalhada(p: { email: string; ip: string }): Promise<void> {
  try {
    const admin = createAdminClient();
    const agora = new Date();
    const contaAdmin = await ehContaAdmin(admin, p.email);
    const limiar = contaAdmin ? LIMIAR_ADMIN : LIMIAR_NORMAL;

    const [porEmail, porIp] = await Promise.all([
      incrementarContador(admin, `login_falha:email:${p.email}`, agora),
      incrementarContador(admin, `login_falha:ip:${p.ip}`, agora),
    ]);

    const tentativas = Math.max(porEmail, porIp);
    if (tentativas < limiar) return;

    const chaveAlerta = porEmail >= limiar ? `login_alerta:email:${p.email}` : `login_alerta:ip:${p.ip}`;
    if (!(await podeAlertar(admin, chaveAlerta, agora))) return;

    await alertarLoginsFalhados({
      email: p.email,
      ip: p.ip,
      tentativas,
      janelaMinutos: JANELA_MINUTOS,
      contaAdmin,
    });
  } catch (err) {
    console.error("registarTentativaFalhada: falha (não bloqueia o login)", err);
  }
}
