"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSessionClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function loginParceiro(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const supabase = await createSessionClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/parceiro/login?erro=1");
  redirect("/parceiro/pedidos");
}

export async function logoutParceiro() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect("/parceiro/login");
}

async function getProfissionalAtual() {
  const supabase = await createSessionClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const admin = createAdminClient();
  const { data } = await admin
    .from("profissionais")
    .select("id, nome, empresa, distrito, concelhos, status")
    .eq("auth_user_id", user.id)
    .eq("status", "aprovado")
    .maybeSingle();
  return data;
}

export { getProfissionalAtual };

export async function aceitarPedido(formData: FormData) {
  const pedidoId = Number(formData.get("id"));
  const pro = await getProfissionalAtual();
  if (!pro) redirect("/parceiro/login");

  const admin = createAdminClient();
  const { data } = await admin
    .from("pedidos")
    .update({ status: "atribuido", profissional_id: pro.id })
    .eq("id", pedidoId)
    .eq("status", "publicado")
    .select("id");

  if (data && data.length > 0) {
    await admin.from("pedido_eventos").insert({
      pedido_id: pedidoId,
      tipo: "aceite",
      descricao: `Aceite por ${pro.empresa || pro.nome} (profissional #${pro.id}).`,
    });
  }

  revalidatePath("/parceiro/pedidos");
  revalidatePath("/admin/pedidos");
  if (!data || data.length === 0) {
    redirect("/parceiro/pedidos?erro=ja_aceite");
  }
  redirect("/parceiro/pedidos?sucesso=1");
}
