import { NextResponse, type NextRequest } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// Confirma o sinal/restante de um pedido depois de uma Checkout Session ser
// paga (síncrona: cartão, MB WAY, Klarna — ou assíncrona: Multibanco).
export async function confirmarPagamento(session: Stripe.Checkout.Session) {
  const pedidoId = Number(session.metadata?.pedido_id);
  const tipo = session.metadata?.tipo === "restante" ? "restante" : "sinal";
  if (!pedidoId || !session.payment_intent) return;

  // Métodos assíncronos (Multibanco) disparam "checkout.session.completed"
  // assim que a referência é gerada — ainda "unpaid", antes do cliente pagar
  // de facto. O pagamento só é confirmado depois, em
  // "checkout.session.async_payment_succeeded". Sem esta checagem, um pedido
  // Multibanco nunca pago seria gravado como pago.
  if (session.payment_status !== "paid") return;

  const supabase = createAdminClient();

  // Idempotência: a Stripe pode reentregar o mesmo evento mais de uma vez.
  // Se já está marcado como pago, não repete a atualização nem duplica o
  // registo no histórico.
  const { data: atual } = await supabase.from("pedidos").select("sinal_pago_em, restante_pago_em").eq("id", pedidoId).maybeSingle();
  const jaPago = tipo === "sinal" ? atual?.sinal_pago_em : atual?.restante_pago_em;
  if (jaPago) return;

  const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent.id;
  const pi = await stripe.paymentIntents.retrieve(paymentIntentId, { expand: ["payment_method"] });
  const metodo = typeof pi.payment_method === "object" && pi.payment_method ? pi.payment_method.type : null;

  await supabase
    .from("pedidos")
    .update({
      [`${tipo}_checkout_session_id`]: session.id,
      [`${tipo}_payment_intent_id`]: paymentIntentId,
      [`${tipo}_metodo`]: metodo,
      [`${tipo}_pago_em`]: new Date().toISOString(),
    })
    .eq("id", pedidoId);

  await supabase.from("pedido_eventos").insert({
    pedido_id: pedidoId,
    tipo: "pagamento",
    descricao: `${tipo === "sinal" ? "Sinal" : "Restante"} pago via Stripe (${metodo ?? "desconhecido"})`,
  });
}

export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return NextResponse.json({ error: "config em falta" }, { status: 400 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch (err) {
    console.error("stripe webhook: assinatura inválida", err);
    return NextResponse.json({ error: "assinatura inválida" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await confirmarPagamento(event.data.object as Stripe.Checkout.Session);
        break;
      case "checkout.session.async_payment_failed": {
        const session = event.data.object as Stripe.Checkout.Session;
        console.warn("stripe webhook: pagamento assíncrono falhou", session.id, session.metadata);
        break;
      }
    }
  } catch (err) {
    console.error("stripe webhook: erro a processar evento", event.type, err);
    return NextResponse.json({ error: "erro interno" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
