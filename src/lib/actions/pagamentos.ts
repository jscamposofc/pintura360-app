"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe } from "@/lib/stripe";
import { exigirMembro } from "@/lib/membro";
import { euros, valorParceiro } from "@/lib/admin-dados";

type CheckoutResult = { ok: true; url: string } | { ok: false; erro: string };

async function criarCheckout(pedidoId: number, referencia: string, tipo: "sinal" | "restante"): Promise<CheckoutResult> {
  const supabase = createAdminClient();
  const { data: pedido } = await supabase
    .from("pedidos")
    .select("id, referencia, servico, estimated_price, sinal_pago_em, restante_pago_em, email")
    .eq("id", pedidoId)
    .eq("referencia", referencia)
    .single();
  if (!pedido) return { ok: false, erro: "Pedido não encontrado." };
  if (!pedido.estimated_price) return { ok: false, erro: "Este pedido ainda não tem valor estimado." };
  if (tipo === "sinal" && pedido.sinal_pago_em) return { ok: false, erro: "O sinal já foi pago." };
  if (tipo === "restante" && pedido.restante_pago_em) return { ok: false, erro: "O restante já foi pago." };
  if (tipo === "restante" && !pedido.sinal_pago_em) return { ok: false, erro: "Falta pagar o sinal primeiro." };

  const valorTotal = Number(pedido.estimated_price);
  const valorEsteTroço = Math.round(valorTotal * 0.5 * 100) / 100;
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    allowed_payment_method_types: ["card", "multibanco", "mb_way", "klarna"],
    line_items: [
      {
        price_data: {
          currency: "eur",
          product_data: { name: `${tipo === "sinal" ? "Sinal (50%)" : "Restante (50%)"} — ${pedido.servico} (${pedido.referencia})` },
          unit_amount: Math.round(valorEsteTroço * 100),
        },
        quantity: 1,
      },
    ],
    customer_email: pedido.email ?? undefined,
    success_url: `${site}/?paid=1`,
    cancel_url: `${site}/?paid=0`,
    metadata: { pedido_id: String(pedidoId), tipo },
  });

  if (!session.url) return { ok: false, erro: "Não foi possível criar o pagamento. Tente novamente." };
  return { ok: true, url: session.url };
}

export async function criarCheckoutSinal(pedidoId: number, referencia: string): Promise<CheckoutResult> {
  return criarCheckout(pedidoId, referencia, "sinal");
}

export async function criarCheckoutRestante(pedidoId: number, referencia: string): Promise<CheckoutResult> {
  return criarCheckout(pedidoId, referencia, "restante");
}

// Admin confirma manualmente o sinal/restante quando o cliente paga por
// transferência direta para o IBAN da Pintura360 (fora do Stripe).
export async function confirmarTransferenciaManual(formData: FormData) {
  const m = await exigirMembro("pedidos_gerir");
  const id = Number(formData.get("id"));
  const tipo = formData.get("tipo") === "restante" ? "restante" : "sinal";
  if (!id) return;

  const supabase = createAdminClient();
  await supabase
    .from("pedidos")
    .update({ [`${tipo}_metodo`]: "transferencia", [`${tipo}_pago_em`]: new Date().toISOString() })
    .eq("id", id);
  await supabase.from("pedido_eventos").insert({
    pedido_id: id,
    tipo: "pagamento",
    descricao: `${tipo === "sinal" ? "Sinal" : "Restante"} confirmado manualmente (transferência bancária) — ${m.nome}`,
  });
  revalidatePath(`/admin/pedidos/${id}`);
  revalidatePath("/admin/pedidos");
}

// Só possível depois de sinal + restante pagos a 100%. Transfere os 60% do
// valor total para a conta Stripe do parceiro (Separate Charges and Transfers
// — o dinheiro do cliente fica retido na Pintura360 até este momento).
export async function autorizarRepasseParceiro(formData: FormData) {
  const m = await exigirMembro("pedidos_gerir");
  const id = Number(formData.get("id"));
  if (!id) return;

  const supabase = createAdminClient();
  const { data: pedido } = await supabase
    .from("pedidos")
    .select("id, estimated_price, sinal_pago_em, restante_pago_em, repasse_autorizado_em, profissional_id, referencia")
    .eq("id", id)
    .single();
  if (!pedido || !pedido.sinal_pago_em || !pedido.restante_pago_em || pedido.repasse_autorizado_em || !pedido.profissional_id) return;

  const { data: pro } = await supabase
    .from("profissionais")
    .select("id, nome, empresa, stripe_account_id, stripe_transfers_ativo")
    .eq("id", pedido.profissional_id)
    .single();
  if (!pro || !pro.stripe_account_id || !pro.stripe_transfers_ativo) return;

  const valor = valorParceiro(pedido.estimated_price);
  if (valor == null) return;

  const transfer = await stripe.transfers.create({
    amount: Math.round(valor * 100),
    currency: "eur",
    destination: pro.stripe_account_id,
    transfer_group: `pedido_${id}`,
    description: `Pintura360 — repasse ${pedido.referencia}`,
  });

  await supabase
    .from("pedidos")
    .update({ repasse_autorizado_em: new Date().toISOString(), repasse_stripe_transfer_id: transfer.id })
    .eq("id", id);
  await supabase.from("pedido_eventos").insert({
    pedido_id: id,
    tipo: "repasse",
    descricao: `Repasse de ${euros(valor)} autorizado para ${pro.empresa || pro.nome} — ${m.nome}`,
  });
  revalidatePath(`/admin/pedidos/${id}`);
  revalidatePath("/admin/pedidos");
}
