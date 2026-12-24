import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { enviarRascunho, estadoEnvio } from "@/lib/tiktok";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Os vídeos vêm SEMPRE do branch instagram-videos deste repositório (o mesmo
// sítio de onde o Instagram os vai buscar). Só se aceita o nome do ficheiro,
// nunca um URL arbitrário.
const ORIGEM = "https://raw.githubusercontent.com/jscamposofc/pintura360-app/instagram-videos/video/";
const VIDEO_OK = /^out\/[a-z0-9-]+\.mp4$/;

function autorizado(request: NextRequest) {
  const esperado = (process.env.TIKTOK_ROUTE_KEY ?? "").trim();
  const recebido = (request.headers.get("x-pintura360-key") ?? "").trim();
  if (!esperado || !recebido) return false;
  const a = Buffer.from(esperado), b = Buffer.from(recebido);
  return a.length === b.length && timingSafeEqual(a, b);
}

// POST { "video": "out/pintura360-<tema>.mp4" } → envia para os rascunhos do TikTok.
export async function POST(request: NextRequest) {
  if (!autorizado(request)) return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const video = typeof body?.video === "string" ? body.video : "";
  if (!VIDEO_OK.test(video)) return NextResponse.json({ erro: "vídeo inválido" }, { status: 400 });

  try {
    const r = await fetch(ORIGEM + video, { cache: "no-store" });
    if (!r.ok) return NextResponse.json({ erro: `vídeo indisponível no GitHub (HTTP ${r.status})` }, { status: 404 });
    const publishId = await enviarRascunho(await r.arrayBuffer());
    return NextResponse.json({ ok: true, publish_id: publishId });
  } catch (e) {
    console.error("tiktok/rascunho POST: falha ao enviar", e);
    return NextResponse.json({ erro: "Não foi possível enviar o vídeo." }, { status: 502 });
  }
}

// GET ?publish_id=… → estado do envio (o TikTok processa o vídeo em segundo plano).
export async function GET(request: NextRequest) {
  if (!autorizado(request)) return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("publish_id") ?? "";
  if (!/^[\w.~-]{1,200}$/.test(id)) return NextResponse.json({ erro: "publish_id inválido" }, { status: 400 });
  try {
    return NextResponse.json(await estadoEnvio(id));
  } catch (e) {
    console.error("tiktok/rascunho GET: falha ao consultar estado", e);
    return NextResponse.json({ erro: "Não foi possível consultar o estado do envio." }, { status: 502 });
  }
}
