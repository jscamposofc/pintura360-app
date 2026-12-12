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

export async function enviarBoasVindas(params: { to: string; nome: string; papel: "cliente" | "profissional" }) {
  const resend = getResend();
  if (!resend) {
    console.warn("RESEND_API_KEY não configurada — email de boas-vindas não enviado a", params.to);
    return;
  }
  const primeiroNome = escapeHtml(params.nome.split(" ")[0] || params.nome);
  const corpo =
    params.papel === "profissional"
      ? `<p>Olá ${primeiroNome},</p><p>A sua conta de profissional foi criada. Falta só preencher a inscrição da sua empresa — entre na sua área de parceiro para continuar.</p><p>Depois de verificarmos os seus dados (normalmente até 48 horas), começa a receber pedidos de clientes na sua zona.</p>`
      : `<p>Olá ${primeiroNome},</p><p>A sua conta Pintura360 foi criada com sucesso. Pode agora pedir orçamentos e acompanhar o estado de cada pedido na sua área de cliente.</p>`;
  try {
    await resend.emails.send({
      from: FROM,
      to: params.to,
      subject: "Bem-vindo(a) à Pintura360",
      html: wrapper("Bem-vindo(a) à Pintura360!", corpo),
    });
  } catch (err) {
    console.error("Falha ao enviar email de boas-vindas", err);
  }
}
