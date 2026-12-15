import { NextResponse, type NextRequest } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// Webhook separado (secret próprio) para eventos de "conta conectada" — a
// Stripe não entrega estes no mesmo destino que os eventos da "sua conta"
// (pagamentos). Mantém o stripe_transfers_ativo do parceiro sempre
// sincronizado, mesmo que ele não volte à página de retorno do onboarding
// depois de a Stripe ativar/revogar a capability mais tarde.
export async function sincronizarTransfersAtivo(account: Stripe.Account) {
  if (!account.id) return;
  const ativo = account.capabilities?.transfers === "active";

  const supabase = createAdminClient();
  const { data: pro } = await supabase
    .from("profissionais")
    .select("id, stripe_transfers_ativo")
    .eq("stripe_account_id", account.id)
    .maybeSingle();
  if (!pro || pro.stripe_transfers_ativo === ativo) return;

  await supabase.from("profissionais").update({ stripe_transfers_ativo: ativo }).eq("id", pro.id);
}

export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_CONNECT_WEBHOOK_SECRET;
  if (!signature || !secret) return NextResponse.json({ error: "config em falta" }, { status: 400 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch (err) {
    console.error("stripe webhook (connect): assinatura inválida", err);
    return NextResponse.json({ error: "assinatura inválida" }, { status: 400 });
  }

  try {
    if (event.type === "account.updated") {
      await sincronizarTransfersAtivo(event.data.object as Stripe.Account);
    }
  } catch (err) {
    console.error("stripe webhook (connect): erro a processar evento", event.type, err);
    return NextResponse.json({ error: "erro interno" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
