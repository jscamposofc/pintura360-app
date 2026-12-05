"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessao } from "@/lib/conta";

// Profissional aprovado aceita um pedido publicado — primeiro a clicar, fica com ele.
// A atualização condicional (status ainda "publicado") evita que dois profissionais
// fiquem com o mesmo pedido ao aceitarem ao mesmo tempo.
export async function aceitarPedido(formData: FormData) {
  const sessao = await getSessao();
  if (!sessao || sessao.papel !== "profissional") redirect("/entrar?tipo=profissional");

  const pedidoId = Number(formData.get("id"));
  if (!pedidoId) return;

  const supabase = createAdminClient();
  const { data: pro } = await supabase
    .from("profissionais")
    .select("id, nome, empresa, status")
    .eq("user_id", sessao.id)
    .maybeSingle();
  if (!pro || pro.status !== "aprovado") redirect("/parceiro");

  const { data } = await supabase
    .from("pedidos")
    .update({ status: "atribuido", profissional_id: pro.id })
    .eq("id", pedidoId)
    .eq("status", "publicado")
    .select("id");

  if (data && data.length > 0) {
    await supabase.from("pedido_eventos").insert({
      pedido_id: pedidoId,
      tipo: "atribuicao",
      descricao: `Aceite por ${pro.empresa || pro.nome} (profissional)`,
    });
  }

  revalidatePath("/parceiro");
  revalidatePath("/admin/pedidos");
  revalidatePath(`/admin/pedidos/${pedidoId}`);

  if (!data || data.length === 0) redirect("/parceiro?erro=ja_aceite");
  redirect("/parceiro?aceite=1");
}
