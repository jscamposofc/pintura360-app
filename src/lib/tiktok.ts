import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

// Ligação ao TikTok (Content Posting API) para enviar os Reels da Pintura360
// para os RASCUNHOS (caixa de entrada) da conta @pintura360.pt. Quem publica
// é sempre uma pessoa, na app do TikTok. Enquanto a app não passar a auditoria
// da TikTok, só o envio para rascunhos (scope video.upload) é usado.
//
// Variáveis de ambiente (Vercel):
//   TIKTOK_CLIENT_KEY     — identificador público da app (developers.tiktok.com)
//   TIKTOK_CLIENT_SECRET  — segredo da app (só no Vercel, nunca no código)
//   TIKTOK_ROUTE_KEY      — chave que protege /api/tiktok/rascunho
// Os tokens da conta ficam na tabela `integracoes` (linha nome = 'tiktok'),
// acessível só pelo service role.

export const TIKTOK_SCOPES = "user.info.basic,video.upload";
const API = "https://open.tiktokapis.com/v2";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://pintura360.pt").replace(/\/$/, "");
export const TIKTOK_REDIRECT_URI = `${SITE_URL}/api/tiktok/callback`;

type Tokens = {
  access_token: string;
  refresh_token: string;
  expira_em: number; // epoch ms do access token
  refresh_expira_em: number; // epoch ms do refresh token
  open_id: string;
  scope: string;
};

function credenciais() {
  const key = (process.env.TIKTOK_CLIENT_KEY ?? "").trim();
  const secret = (process.env.TIKTOK_CLIENT_SECRET ?? "").trim();
  if (!key || !secret) throw new Error("TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET em falta no ambiente.");
  return { key, secret };
}

export function urlAutorizacao(state: string) {
  const { key } = credenciais();
  const u = new URL("https://www.tiktok.com/v2/auth/authorize/");
  u.searchParams.set("client_key", key);
  u.searchParams.set("scope", TIKTOK_SCOPES);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("redirect_uri", TIKTOK_REDIRECT_URI);
  u.searchParams.set("state", state);
  return u.toString();
}

async function pedirToken(campos: Record<string, string>): Promise<Tokens> {
  const { key, secret } = credenciais();
  const res = await fetch(`${API}/oauth/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_key: key, client_secret: secret, ...campos }),
    cache: "no-store",
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.access_token) {
    throw new Error(`TikTok token: ${j.error ?? res.status} ${j.error_description ?? ""}`.trim());
  }
  const agora = Date.now();
  return {
    access_token: j.access_token,
    refresh_token: j.refresh_token,
    expira_em: agora + Number(j.expires_in ?? 0) * 1000,
    refresh_expira_em: agora + Number(j.refresh_expires_in ?? 0) * 1000,
    open_id: j.open_id ?? "",
    scope: j.scope ?? "",
  };
}

async function guardar(t: Tokens) {
  const { error } = await createAdminClient()
    .from("integracoes")
    .upsert({ nome: "tiktok", dados: t, atualizado_em: new Date().toISOString() });
  if (error) throw new Error(`Não foi possível guardar os tokens do TikTok: ${error.message}`);
}

export async function trocarCodigo(code: string) {
  const t = await pedirToken({ code, grant_type: "authorization_code", redirect_uri: TIKTOK_REDIRECT_URI });
  await guardar(t);
  return t;
}

// Devolve um access token válido, renovando-o (e guardando o novo) se faltar
// menos de 10 minutos para expirar.
export async function accessToken(): Promise<string> {
  const { data, error } = await createAdminClient().from("integracoes").select("dados").eq("nome", "tiktok").maybeSingle();
  if (error) throw new Error(`Erro a ler os tokens do TikTok: ${error.message}`);
  const t = data?.dados as Tokens | undefined;
  if (!t?.refresh_token) throw new Error("Conta TikTok ainda não ligada (abrir /api/tiktok/login).");
  if (t.expira_em - Date.now() > 10 * 60 * 1000) return t.access_token;
  const novo = await pedirToken({ grant_type: "refresh_token", refresh_token: t.refresh_token });
  await guardar(novo);
  return novo.access_token;
}

// Envia um MP4 para os rascunhos do TikTok (upload direto do ficheiro, num só
// bloco: os Reels têm bem menos de 64 MB). Devolve o publish_id.
export async function enviarRascunho(video: ArrayBuffer): Promise<string> {
  const tamanho = video.byteLength;
  if (tamanho > 64 * 1024 * 1024) throw new Error("Vídeo com mais de 64 MB: não suportado num só bloco.");
  const token = await accessToken();

  const init = await fetch(`${API}/post/publish/inbox/video/init/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({ source_info: { source: "FILE_UPLOAD", video_size: tamanho, chunk_size: tamanho, total_chunk_count: 1 } }),
    cache: "no-store",
  });
  const ij = await init.json().catch(() => ({}));
  if (!init.ok || ij?.error?.code !== "ok" || !ij?.data?.upload_url) {
    throw new Error(`TikTok init: ${ij?.error?.code ?? init.status} ${ij?.error?.message ?? ""}`.trim());
  }

  const up = await fetch(ij.data.upload_url, {
    method: "PUT",
    headers: { "Content-Type": "video/mp4", "Content-Range": `bytes 0-${tamanho - 1}/${tamanho}` },
    body: video,
    cache: "no-store",
  });
  if (!up.ok) throw new Error(`TikTok upload: HTTP ${up.status}`);
  return ij.data.publish_id as string;
}

export async function estadoEnvio(publishId: string) {
  const token = await accessToken();
  const res = await fetch(`${API}/post/publish/status/fetch/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({ publish_id: publishId }),
    cache: "no-store",
  });
  const j = await res.json().catch(() => ({}));
  return { ok: res.ok && j?.error?.code === "ok", status: j?.data?.status ?? null, motivo: j?.data?.fail_reason ?? j?.error?.message ?? null };
}
