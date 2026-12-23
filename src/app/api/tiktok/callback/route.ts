import { NextResponse, type NextRequest } from "next/server";
import { getMembro } from "@/lib/membro";
import { trocarCodigo } from "@/lib/tiktok";

export const dynamic = "force-dynamic";

const texto = (msg: string, status = 200) =>
  new NextResponse(msg, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

// Regresso do TikTok depois de autorizar a app. Confirma o "state" e a sessão
// do dono, troca o código pelos tokens e guarda-os na tabela integracoes.
export async function GET(request: NextRequest) {
  const membro = await getMembro();
  if (!membro?.dono) return texto("Sem permissão.", 403);

  const p = request.nextUrl.searchParams;
  const state = p.get("state");
  const cookie = request.cookies.get("tiktok_state")?.value;
  if (!state || !cookie || state !== cookie) return texto("Pedido inválido (state). Volte a abrir /api/tiktok/login.", 400);
  if (p.get("error")) return texto(`O TikTok recusou a autorização: ${p.get("error_description") ?? p.get("error")}`, 400);
  const code = p.get("code");
  if (!code) return texto("Falta o código de autorização.", 400);

  try {
    const t = await trocarCodigo(code);
    const res = texto(`Conta TikTok ligada à Pintura360 (permissões: ${t.scope}). Pode fechar esta página.`);
    res.cookies.delete({ name: "tiktok_state", path: "/api/tiktok" });
    return res;
  } catch (e) {
    console.error(e);
    return texto("Não foi possível ligar a conta TikTok. Tente novamente.", 502);
  }
}
