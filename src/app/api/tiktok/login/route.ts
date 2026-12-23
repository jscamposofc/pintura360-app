import { NextResponse } from "next/server";
import { getMembro } from "@/lib/membro";
import { urlAutorizacao } from "@/lib/tiktok";

export const dynamic = "force-dynamic";

// Início da ligação da conta TikTok (uma única vez). Só o dono da Pintura360,
// com sessão iniciada no painel de gestão, pode ligar a conta.
export async function GET() {
  const membro = await getMembro();
  if (!membro?.dono) {
    return new NextResponse("Inicie sessão no painel de gestão como administrador e volte a abrir este link.", { status: 403 });
  }
  const state = crypto.randomUUID();
  const res = NextResponse.redirect(urlAutorizacao(state));
  res.cookies.set("tiktok_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/api/tiktok", maxAge: 600 });
  return res;
}
