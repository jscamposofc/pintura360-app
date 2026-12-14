"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { exigirMembro } from "@/lib/membro";
import { BUCKET_FOTOS } from "@/lib/storage";
import { conteudoCorrespondeAoTipo } from "@/lib/file-validation";
import { notificarPedidoPublicado, notificarRestantePendente } from "@/lib/email";
import { normalizarTexto } from "@/lib/normalizar-texto";
import { valorParceiro } from "@/lib/admin-dados";
import { calcDeposit } from "@/lib/pricing";

const ESTADOS_VALIDOS = ["novo", "contactado", "publicado", "atribuido", "pago", "concluido", "cancelado"];
const ESTADO_TEXTO: Record<string, string> = {
  novo: "Novo", contactado: "Contactado", publicado: "Publicado aos profissionais", atribuido: "Atribuído", pago: "Sinal pago", concluido: "Concluído", cancelado: "Cancelado",
};


function revalidarPedido(id: number) {
  revalidatePath("/admin/pedidos");
  revalidatePath(`/admin/pedidos/${id}`);
}

async function registarEvento(pedidoId: number, tipo: string, descricao: string, autor: string) {
  const supabase = createAdminClient();
  await supabase.from("pedido_eventos").insert({ pedido_id: pedidoId, tipo, descricao: `${descricao} (${autor})` });
}

// ---------- Pedidos ----------

export async function atualizarEstado(formData: FormData) {
  const m = await exigirMembro("pedidos_gerir");
  const id = Number(formData.get("id"));
  const status = String(formData.get("status") ?? "");
  const nota = String(formData.get("nota") ?? "").trim().slice(0, 500);
  if (!id || !ESTADOS_VALIDOS.includes(status)) return;

  const supabase = createAdminClient();
  const { data: atual } = await supabase
    .from("pedidos")
    .select("status, nome, email, servico, referencia, estimated_price, restante_pago_em")
    .eq("id", id)
    .single();
  if (!atual) return;
  if (atual.status !== status) {
    await supabase.from("pedidos").update({ status }).eq("id", id);
    await registarEvento(id, "estado", `Estado: ${ESTADO_TEXTO[atual.status] ?? atual.status} → ${ESTADO_TEXTO[status]}${nota ? ` — ${nota}` : ""}`, m.nome);

    // Trabalho concluído com o restante ainda por pagar: avisa o cliente por
    // email, com um link para pagar na área dele.
    if (status === "concluido" && !atual.restante_pago_em && atual.email) {
      const valorRestante = calcDeposit(Number(atual.estimated_price ?? 0)).depois;
      await notificarRestantePendente(
        { email: atual.email, nome: atual.nome },
        { referencia: atual.referencia ?? `#${id}`, servico: atual.servico, valorRestante }
      );
    }
  } else if (nota) {
    await registarEvento(id, "nota", nota, m.nome);
  }
  revalidarPedido(id);
}

// Publica o pedido para todos os profissionais aprovados da zona: deixa de ser
// atribuído manualmente e passa a poder ser aceite por quem chegar primeiro.
export async function publicarPedido(formData: FormData) {
  const m = await exigirMembro("pedidos_gerir");
  const id = Number(formData.get("id"));
  if (!id) return;
  const supabase = createAdminClient();
  const { data: atual } = await supabase
    .from("pedidos")
    .select("status, servico, concelho, distrito, estimated_price, referencia")
    .eq("id", id)
    .single();
  if (!atual || !["novo", "contactado"].includes(atual.status)) return;
  await supabase.from("pedidos").update({ status: "publicado" }).eq("id", id);
  await registarEvento(id, "estado", "Pedido publicado aos profissionais da zona", m.nome);
  revalidarPedido(id);
  revalidatePath("/parceiro");

  // Avisa por email só os parceiros aprovados cuja zona cobre este pedido —
  // mesma regra de correspondência usada para mostrar o pedido em /parceiro.
  const { data: aprovados } = await supabase
    .from("profissionais")
    .select("email, nome, distrito, concelhos")
    .eq("status", "aprovado");
  const alvo = (aprovados ?? []).filter(
    (pro) =>
      normalizarTexto(pro.distrito ?? "") === normalizarTexto(atual.distrito ?? "") ||
      (pro.concelhos as string[]).some((c) => normalizarTexto(c) === normalizarTexto(atual.concelho))
  );
  await Promise.all(
    alvo.map((pro) =>
      notificarPedidoPublicado(
        { email: pro.email, nome: pro.nome },
        {
          referencia: atual.referencia ?? `#${id}`,
          servico: atual.servico,
          concelho: atual.concelho,
          valorParceiro: valorParceiro(atual.estimated_price),
        }
      )
    )
  );
}

export async function atribuirPedido(formData: FormData) {
  const m = await exigirMembro("pedidos_atribuir");
  const id = Number(formData.get("id"));
  const profissionalId = Number(formData.get("profissional_id"));
  if (!id || !profissionalId) return;

  const supabase = createAdminClient();
  const [{ data: pedido }, { data: pro }] = await Promise.all([
    supabase.from("pedidos").select("status").eq("id", id).single(),
    supabase.from("profissionais").select("id, nome, empresa, status").eq("id", profissionalId).single(),
  ]);
  if (!pedido || !pro || pro.status !== "aprovado") return;

  const novoEstado = ["novo", "contactado", "publicado"].includes(pedido.status) ? "atribuido" : pedido.status;
  await supabase.from("pedidos").update({ profissional_id: profissionalId, status: novoEstado }).eq("id", id);
  await registarEvento(id, "atribuicao", `Atribuído a ${pro.empresa || pro.nome}`, m.nome);
  revalidarPedido(id);
}

export async function removerAtribuicao(formData: FormData) {
  const m = await exigirMembro("pedidos_atribuir");
  const id = Number(formData.get("id"));
  if (!id) return;
  const supabase = createAdminClient();
  const { data: pedido } = await supabase.from("pedidos").select("status").eq("id", id).single();
  if (!pedido) return;
  const novoEstado = pedido.status === "atribuido" ? "contactado" : pedido.status;
  await supabase.from("pedidos").update({ profissional_id: null, status: novoEstado }).eq("id", id);
  await registarEvento(id, "atribuicao", "Atribuição removida", m.nome);
  revalidarPedido(id);
}

export async function guardarNotas(formData: FormData) {
  await exigirMembro("pedidos_gerir");
  const id = Number(formData.get("id"));
  const notas = String(formData.get("notas_admin") ?? "").trim().slice(0, 4000);
  if (!id) return;
  const supabase = createAdminClient();
  await supabase.from("pedidos").update({ notas_admin: notas || null }).eq("id", id);
  revalidarPedido(id);
}

// Descrição do trabalho visível ao parceiro (na lista de disponíveis e no
// trabalho atribuído) — ao contrário de notas_admin, que é só da equipa.
export async function guardarNotasParceiro(formData: FormData) {
  await exigirMembro("pedidos_gerir");
  const id = Number(formData.get("id"));
  const notas = String(formData.get("notas_parceiro") ?? "").trim().slice(0, 2000);
  if (!id) return;
  const supabase = createAdminClient();
  await supabase.from("pedidos").update({ notas_parceiro: notas || null }).eq("id", id);
  revalidarPedido(id);
  revalidatePath("/parceiro");
}

const MAX_FOTOS_ADMIN = 12;

// Fotografias que a equipa anexa (além das do cliente) para o parceiro ver
// antes de aceitar/receber o trabalho. Ficam numa coluna à parte para nunca
// se perderem se as fotos do cliente forem recalculadas.
export async function adicionarFotosAdmin(formData: FormData) {
  const m = await exigirMembro("pedidos_gerir");
  const id = Number(formData.get("id"));
  const ficheiros = formData.getAll("fotos").filter((f): f is File => f instanceof File && f.size > 0);
  if (!id || !ficheiros.length) return;

  const supabase = createAdminClient();
  const { data: pedido } = await supabase.from("pedidos").select("fotos_admin").eq("id", id).single();
  if (!pedido) return;
  const existentes: string[] = pedido.fotos_admin ?? [];

  const novos: string[] = [];
  for (const ficheiro of ficheiros.slice(0, MAX_FOTOS_ADMIN - existentes.length)) {
    const contentType = ficheiro.type || "image/jpeg";
    const bytes = new Uint8Array(await ficheiro.arrayBuffer());
    // Confere os bytes reais para os tipos com assinatura simples (JPEG/PNG).
    // Cobertura parcial: WEBP/HEIC/HEIF continuam sem esta checagem extra —
    // o bucket já restringe tipo e tamanho a nível de infraestrutura.
    if (!conteudoCorrespondeAoTipo(bytes, contentType)) continue;
    const ext = (ficheiro.name.split(".").pop() || "jpg").toLowerCase().slice(0, 5);
    const path = `pedido_${id}/admin_${Date.now()}_${novos.length}.${ext}`;
    const { error } = await supabase.storage.from(BUCKET_FOTOS).upload(path, bytes, { contentType });
    if (!error) novos.push(path);
  }
  if (novos.length) {
    await supabase.from("pedidos").update({ fotos_admin: [...existentes, ...novos] }).eq("id", id);
    await registarEvento(id, "fotos", `${novos.length} fotografia(s) adicionada(s) para o parceiro`, m.nome);
  }
  revalidarPedido(id);
  revalidatePath("/parceiro");
}

export async function removerFotoAdmin(formData: FormData) {
  await exigirMembro("pedidos_gerir");
  const id = Number(formData.get("id"));
  const path = String(formData.get("path") ?? "");
  if (!id || !path) return;
  const supabase = createAdminClient();
  const { data: pedido } = await supabase.from("pedidos").select("fotos_admin").eq("id", id).single();
  if (!pedido) return;
  const restantes = (pedido.fotos_admin ?? []).filter((p: string) => p !== path);
  await supabase.storage.from(BUCKET_FOTOS).remove([path]);
  await supabase.from("pedidos").update({ fotos_admin: restantes }).eq("id", id);
  revalidarPedido(id);
  revalidatePath("/parceiro");
}

// ---------- Profissionais ----------

async function mudarEstadoProfissional(formData: FormData, status: "aprovado" | "rejeitado" | "pendente") {
  await exigirMembro("profissionais_gerir");
  const id = Number(formData.get("id"));
  if (!id) return;
  const supabase = createAdminClient();
  await supabase.from("profissionais").update({ status }).eq("id", id);
  revalidatePath("/admin/profissionais");
  revalidatePath("/admin/pedidos", "layout");
}

export async function aprovarProfissional(formData: FormData) {
  await mudarEstadoProfissional(formData, "aprovado");
}

export async function rejeitarProfissional(formData: FormData) {
  await mudarEstadoProfissional(formData, "rejeitado");
}

export async function reverProfissional(formData: FormData) {
  await mudarEstadoProfissional(formData, "pendente");
}
