import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const RETENCAO_DIAS = 90;

// Limpa rate_limit_tentativas (contadores de rate limiting e de alerta de
// login falhado) com mais de 90 dias. Chamado pelo Vercel Cron (ver
// vercel.json) — a Vercel envia "Authorization: Bearer $CRON_SECRET"
// automaticamente nessa chamada.
export async function GET(request: NextRequest) {
  const esperado = process.env.CRON_SECRET;
  const recebido = request.headers.get("authorization");
  if (!esperado || recebido !== `Bearer ${esperado}`) {
    return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  }

  const limite = new Date(Date.now() - RETENCAO_DIAS * 24 * 60 * 60 * 1000).toISOString();
  const admin = createAdminClient();
  const { error, count } = await admin
    .from("rate_limit_tentativas")
    .delete({ count: "exact" })
    .lt("atualizado_em", limite);

  if (error) {
    console.error("cron/limpar-tentativas: falha ao limpar", error);
    return NextResponse.json({ erro: "falha ao limpar" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, removidos: count ?? 0 });
}
