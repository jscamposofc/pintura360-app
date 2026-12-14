"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe } from "@/lib/stripe";
import { getSessao } from "@/lib/conta";

// Cria (se necessário) a conta Stripe Connect do parceiro e devolve o link de
// onboarding hospedado pelo Stripe. Conta só para receber transfers (nunca
// aceita pagamentos diretamente) — dashboard Express, simples para quem não
// é técnico.
export async function iniciarOnboardingStripe() {
  const sessao = await getSessao();
  if (!sessao || sessao.papel !== "profissional") redirect("/entrar?tipo=profissional");

  const supabase = createAdminClient();
  const { data: pro } = await supabase
    .from("profissionais")
    .select("id, email, stripe_account_id")
    .eq("user_id", sessao.id)
    .maybeSingle();
  if (!pro) redirect("/parceiro");

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://pintura360.pt";
  let accountId = pro.stripe_account_id;
  let linkUrl: string;

  // Uma falha de comunicação com a Stripe (ex.: chave ainda não configurada
  // em produção) nunca deve derrubar a página do parceiro inteira — mostra
  // um aviso e deixa continuar tentando mais tarde.
  try {
    if (!accountId) {
      const account = await stripe.accounts.create({
        country: "PT",
        email: pro.email,
        capabilities: { transfers: { requested: true } },
        controller: {
          losses: { payments: "application" },
          fees: { payer: "application" },
          stripe_dashboard: { type: "express" },
        },
      });
      accountId = account.id;
      await supabase.from("profissionais").update({ stripe_account_id: accountId }).eq("id", pro.id);
    }

    const link = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: `${site}/parceiro/stripe/retorno?refresh=1`,
      return_url: `${site}/parceiro/stripe/retorno`,
      type: "account_onboarding",
    });
    linkUrl = link.url;
  } catch (err) {
    console.error("iniciarOnboardingStripe: falha ao comunicar com a Stripe", err);
    redirect("/parceiro?stripe=erro");
  }

  redirect(linkUrl);
}
