import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe } from "@/lib/stripe";
import { getSessao } from "@/lib/conta";

export const dynamic = "force-dynamic";

// Depois do onboarding Stripe (ou de um "refresh" a meio), confirma se a
// capability de transfers já está ativa e guarda isso em profissionais.
export default async function RetornoStripe({
  searchParams,
}: {
  searchParams: Promise<{ refresh?: string }>;
}) {
  const sp = await searchParams;
  const sessao = await getSessao();
  if (!sessao || sessao.papel !== "profissional") redirect("/entrar?tipo=profissional");

  const supabase = createAdminClient();
  const { data: pro } = await supabase
    .from("profissionais")
    .select("id, stripe_account_id")
    .eq("user_id", sessao.id)
    .maybeSingle();

  if (pro?.stripe_account_id) {
    let ativo = false;
    try {
      const account = await stripe.accounts.retrieve(pro.stripe_account_id);
      ativo = account.capabilities?.transfers === "active";
      await supabase.from("profissionais").update({ stripe_transfers_ativo: ativo }).eq("id", pro.id);
    } catch (err) {
      // Falha ao falar com a Stripe nunca deve derrubar esta página — cai no
      // mesmo caminho de "ainda incompleto", sem travar o parceiro aqui.
      console.error("RetornoStripe: falha ao consultar a Stripe", err);
    }
    if (!ativo && sp.refresh !== "1") redirect("/parceiro?stripe=incompleto");
    redirect(ativo ? "/parceiro?stripe=ativo" : "/parceiro?stripe=incompleto");
  }

  redirect("/parceiro");
}
