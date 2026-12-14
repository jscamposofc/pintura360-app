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
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://pintura360.pt";

  try {
    const session = await stripe.checkout.sessions.create(
      {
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
      },
      // Um clique duplo ou duas abas para o mesmo pedido/parcela devolvem a
      // MESMA Checkout Session em vez de criar duas cobranças reais distintas.
      { idempotencyKey: `checkout_${pedidoId}_${tipo}_${pedido.referencia}` }
    );

    if (!session.url) return { ok: false, erro: "Não foi possível criar o pagamento. Tente novamente." };
    return { ok: true, url: session.url };
  } catch (err) {
    console.error("criarCheckout: falha ao comunicar com a Stripe", err);
    return { ok: false, erro: "Não foi possível iniciar o pagamento. Tente novamente mais tarde." };
  }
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

  // Reivindicação atómica: só avança quem conseguir mudar
  // repasse_autorizado_em de null para agora, com as condições checadas na
  // própria cláusula WHERE. Fecha a janela de corrida de dois cliques (ou
  // dois pedidos simultâneos) autorizarem o mesmo repasse duas vezes — sem
  // isto, ambos passariam na checagem antes de qualquer um gravar o resultado.
  const { data: reivindicado } = await supabase
    .from("pedidos")
    .update({ repasse_autorizado_em: new Date().toISOString() })
    .eq("id", id)
    .is("repasse_autorizado_em", null)
    .not("sinal_pago_em", "is", null)
    .not("restante_pago_em", "is", null)
    .select("id, estimated_price, profissional_id, referencia")
    .maybeSingle();
  if (!reivindicado) return; // já autorizado, a decorrer em paralelo, ou condições não cumpridas

  const { data: pro } = reivindicado.profissional_id
    ? await supabase
        .from("profissionais")
        .select("id, nome, empresa, stripe_account_id, stripe_transfers_ativo")
        .eq("id", reivindicado.profissional_id)
        .single()
    : { data: null };

  const valor = valorParceiro(reivindicado.estimated_price);

  if (!pro || !pro.stripe_account_id || !pro.stripe_transfers_ativo || valor == null) {
    // Não foi possível transferir de facto — reverte a reivindicação para
    // poder ser tentada de novo mais tarde.
    await supabase.from("pedidos").update({ repasse_autorizado_em: null }).eq("id", id);
    return;
  }

  try {
    const transfer = await stripe.transfers.create(
      {
        amount: Math.round(valor * 100),
        currency: "eur",
        destination: pro.stripe_account_id,
        transfer_group: `pedido_${id}`,
        description: `Pintura360 — repasse ${reivindicado.referencia}`,
      },
      { idempotencyKey: `repasse_${id}` }
    );

    await supabase.from("pedidos").update({ repasse_stripe_transfer_id: transfer.id }).eq("id", id);
    await supabase.from("pedido_eventos").insert({
      pedido_id: id,
      tipo: "repasse",
      descricao: `Repasse de ${euros(valor)} autorizado para ${pro.empresa || pro.nome} — ${m.nome}`,
    });
  } catch (err) {
    // A transferência falhou de facto (erro da Stripe) — reverte a
    // reivindicação para o admin poder tentar de novo.
    await supabase.from("pedidos").update({ repasse_autorizado_em: null }).eq("id", id);
    console.error("autorizarRepasseParceiro: falha ao transferir", err);
  }

  revalidatePath(`/admin/pedidos/${id}`);
  revalidatePath("/admin/pedidos");
}
