import "server-only";
import { Resend } from "resend";
import { escapeHtml } from "@/lib/html-escape";

const FROM = "Pintura360 <geral@pintura360.pt>";

function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

function wrapper(titulo: string, corpoHtml: string): string {
  return `
  <div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:#F7F8FA;padding:32px 16px">
    <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #E4E8F0">
      <div style="background:#0B1F3D;padding:20px 28px">
        <span style="color:#fff;font-weight:800;font-size:18px;letter-spacing:-.01em">PINTURA<span style="color:#F5821F">360</span></span>
      </div>
      <div style="padding:28px">
        <h1 style="font-size:20px;color:#0B1F3D;margin:0 0 16px">${titulo}</h1>
        <div style="font-size:15px;line-height:1.6;color:#12203B">${corpoHtml}</div>
      </div>
      <div style="padding:16px 28px;border-top:1px solid #E4E8F0;font-size:12px;color:#94A0B8">
        Pintura360 · Grande Lisboa · <a href="https://pintura360.pt" style="color:#94A0B8">pintura360.pt</a>
      </div>
    </div>
  </div>`;
}

// Envio genérico, usado por todos os avisos abaixo — nunca deixa um erro do
// Resend (ou a falta de RESEND_API_KEY) interromper a ação que o chamou.
async function enviar(params: { to: string; assunto: string; titulo: string; corpoHtml: string; contexto: string }) {
  const resend = getResend();
  if (!resend) {
    console.warn(`RESEND_API_KEY não configurada — email "${params.contexto}" não enviado a`, params.to);
    return;
  }
  try {
    await resend.emails.send({
      from: FROM,
      to: params.to,
      subject: params.assunto,
      html: wrapper(params.titulo, params.corpoHtml),
    });
  } catch (err) {
    console.error(`Falha ao enviar email "${params.contexto}"`, err);
  }
}

export async function enviarBoasVindas(params: { to: string; nome: string; papel: "cliente" | "profissional" }) {
  const primeiroNome = escapeHtml(params.nome.split(" ")[0] || params.nome);
  const corpo =
    params.papel === "profissional"
      ? `<p>Olá ${primeiroNome},</p><p>A sua conta de profissional foi criada. Falta só preencher a inscrição da sua empresa — entre na sua área de parceiro para continuar.</p><p>Depois de verificarmos os seus dados (normalmente até 48 horas), começa a receber pedidos de clientes na sua zona.</p>`
      : `<p>Olá ${primeiroNome},</p><p>A sua conta Pintura360 foi criada com sucesso. Pode agora pedir orçamentos e acompanhar o estado de cada pedido na sua área de cliente.</p>`;
  await enviar({ to: params.to, assunto: "Bem-vindo(a) à Pintura360", titulo: "Bem-vindo(a) à Pintura360!", corpoHtml: corpo, contexto: "boas-vindas" });
}

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://pintura360.pt").replace(/\/+$/, "");

// Aviso à equipa (ADMIN_EMAIL) quando um pedido novo é registado no site.
export async function notificarNovoPedido(p: {
  id: number; referencia: string; servico: string; nome: string; telefone: string;
  concelho: string; plano: string | null; precoEstimado: number;
}) {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) return;
  const corpo = `
    <p>Chegou um pedido novo.</p>
    <p>
      <strong>Referência:</strong> ${escapeHtml(p.referencia)}<br>
      <strong>Cliente:</strong> ${escapeHtml(p.nome)} · ${escapeHtml(p.telefone)}<br>
      <strong>Serviço:</strong> ${escapeHtml(p.servico)}${p.plano ? ` · Plano ${escapeHtml(p.plano)}` : ""}<br>
      <strong>Localidade:</strong> ${escapeHtml(p.concelho)}<br>
      <strong>Valor estimado:</strong> ${Math.round(p.precoEstimado)} €
    </p>
    <p><a href="${SITE}/admin/pedidos/${p.id}" style="color:#F5821F">Abrir no painel →</a></p>`;
  await enviar({
    to: adminEmail,
    assunto: `Novo pedido — ${p.referencia}`,
    titulo: "Novo pedido recebido",
    corpoHtml: corpo,
    contexto: "novo pedido (admin)",
  });
}

// Aviso à equipa (ADMIN_EMAIL) quando um profissional se inscreve.
export async function notificarNovoParceiro(pro: {
  id: number; nome: string; empresa: string | null; distrito: string; concelhos: string[]; anos_experiencia: number;
}) {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) return;
  const corpo = `
    <p>Há uma inscrição de parceiro à espera de aprovação.</p>
    <p>
      <strong>Nome:</strong> ${escapeHtml(pro.nome)}${pro.empresa ? ` · ${escapeHtml(pro.empresa)}` : ""}<br>
      <strong>Zona:</strong> ${escapeHtml(pro.distrito)} (${pro.concelhos.map((c) => escapeHtml(c)).join(", ")})<br>
      <strong>Experiência:</strong> ${pro.anos_experiencia} anos
    </p>
    <p><a href="${SITE}/admin/profissionais" style="color:#F5821F">Rever inscrição →</a></p>`;
  await enviar({
    to: adminEmail,
    assunto: `Nova inscrição de parceiro — ${pro.nome}`,
    titulo: "Novo parceiro inscrito",
    corpoHtml: corpo,
    contexto: "novo parceiro (admin)",
  });
}

// Aviso a um parceiro aprovado, quando um pedido é publicado na zona dele —
// mostra só o que ele recebe (valorParceiro), nunca o preço pago pelo cliente.
export async function notificarPedidoPublicado(parceiro: { email: string; nome: string }, p: {
  referencia: string; servico: string; concelho: string; valorParceiro: number | null;
}) {
  const primeiroNome = escapeHtml(parceiro.nome.split(" ")[0] || parceiro.nome);
  const corpo = `
    <p>Olá ${primeiroNome},</p>
    <p>Há um trabalho novo disponível na sua zona — o primeiro a aceitar fica com ele.</p>
    <p>
      <strong>Serviço:</strong> ${escapeHtml(p.servico)}<br>
      <strong>Localidade:</strong> ${escapeHtml(p.concelho)}<br>
      ${p.valorParceiro != null ? `<strong>Você recebe:</strong> ${p.valorParceiro} €<br>` : ""}
    </p>
    <p><a href="${SITE}/parceiro" style="color:#F5821F">Ver e aceitar →</a></p>`;
  await enviar({
    to: parceiro.email,
    assunto: "Novo trabalho disponível na sua zona — Pintura360",
    titulo: "Trabalho disponível",
    corpoHtml: corpo,
    contexto: `pedido publicado (parceiro ${parceiro.email})`,
  });
}

// Aviso ao cliente quando o pedido é marcado como concluído e ainda falta
// pagar o restante (50% final).
export async function notificarRestantePendente(
  cliente: { email: string; nome: string },
  p: { referencia: string; servico: string; valorRestante: number }
) {
  const primeiroNome = escapeHtml(cliente.nome.split(" ")[0] || cliente.nome);
  const corpo = `
    <p>Olá ${primeiroNome},</p>
    <p>O seu trabalho de ${escapeHtml(p.servico)} (referência ${escapeHtml(p.referencia)}) foi concluído!</p>
    <p>
      <strong>Falta pagar o restante:</strong> ${Math.round(p.valorRestante)} €
    </p>
    <p><a href="${SITE}/cliente" style="color:#F5821F">Pagar o restante →</a></p>`;
  await enviar({
    to: cliente.email,
    assunto: `Trabalho concluído — falta pagar o restante (${p.referencia})`,
    titulo: "Trabalho concluído",
    corpoHtml: corpo,
    contexto: `restante pendente (cliente ${cliente.email})`,
  });
}

// Aviso à equipa quando há tentativas de login falhadas repetidas para o
// mesmo email ou o mesmo IP. Nunca inclui a palavra-passe tentada, nem
// links de ação (só informação, para investigação manual).
export async function alertarLoginsFalhados(p: {
  email: string; ip: string; tentativas: number; janelaMinutos: number; contaAdmin: boolean;
}) {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) return;
  const corpo = `
    <p>Foram detetadas tentativas de login falhadas repetidas.</p>
    <p>
      <strong>Conta visada:</strong> ${escapeHtml(p.email)}${p.contaAdmin ? " (conta de administração)" : ""}<br>
      <strong>IP:</strong> ${escapeHtml(p.ip)}<br>
      <strong>Tentativas:</strong> ${p.tentativas} em ${p.janelaMinutos} minutos
    </p>`;
  await enviar({
    to: adminEmail,
    assunto: "Pintura360 — tentativas de login falhadas repetidas",
    titulo: "Tentativas de login falhadas",
    corpoHtml: corpo,
    contexto: `alerta login falhado (${p.email})`,
  });
}
