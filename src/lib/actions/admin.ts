"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAdminUser } from "@/lib/supabase/server";

async function exigirAdmin() {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
}

async function registarEvento(
  supabase: ReturnType<typeof createAdminClient>,
  pedidoId: number,
  tipo: string,
  descricao: string
) {
  await supabase.from("pedido_eventos").insert({ pedido_id: pedidoId, tipo, descricao });
}

export async function aprovarProfissional(formData: FormData) {
  await exigirAdmin();
  const id = Number(formData.get("id"));
  const supabase = createAdminClient();
  await supabase.from("profissionais").update({ status: "aprovado" }).eq("id", id);

  const { data: pro } = await supabase
    .from("profissionais")
    .select("id, email, auth_user_id")
    .eq("id", id)
    .maybeSingle();

  if (pro && !pro.auth_user_id) {
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    const { data: invited, error } = await supabase.auth.admin.inviteUserByEmail(pro.email, {
      redirectTo: `${site}/parceiro/definir-password`,
    });
    if (!error && invited?.user) {
      await supabase.from("profissionais").update({ auth_user_id: invited.user.id }).eq("id", id);
    }
  }

  revalidatePath("/admin/profissionais");
}

export async function rejeitarProfissional(formData: FormData) {
  await exigirAdmin();
  const id = Number(formData.get("id"));
  const supabase = createAdminClient();
  await supabase.from("profissionais").update({ status: "rejeitado" }).eq("id", id);
  revalidatePath("/admin/profissionais");
}

export async function publicarPedido(formData: FormData) {
  await exigirAdmin();
  const id = Number(formData.get("id"));
  const supabase = createAdminClient();
  await supabase.from("pedidos").update({ status: "publicado" }).eq("id", id);
  await registarEvento(supabase, id, "publicado", "Pedido publicado para profissionais pelo admin.");
  revalidatePath("/admin/pedidos");
  revalidatePath("/parceiro/pedidos");
}

export async function atribuirPedido(formData: FormData) {
  await exigirAdmin();
  const id = Number(formData.get("id"));
  const profissionalId = formData.get("profissional_id");
  const supabase = createAdminClient();
  await supabase
    .from("pedidos")
    .update({
      status: "atribuido",
      profissional_id: profissionalId ? Number(profissionalId) : null,
    })
    .eq("id", id);
  await registarEvento(supabase, id, "atribuido_manualmente", `Atribuído manualmente pelo admin (profissional #${profissionalId || "—"}).`);
  revalidatePath("/admin/pedidos");
}

export async function marcarPedido(formData: FormData) {
  await exigirAdmin();
  const id = Number(formData.get("id"));
  const status = String(formData.get("status") ?? "novo");
  const supabase = createAdminClient();
  await supabase.from("pedidos").update({ status }).eq("id", id);
  await registarEvento(supabase, id, "estado_alterado", `Estado alterado para "${status}" pelo admin.`);
  revalidatePath("/admin/pedidos");
}
