import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfissionalAtual, aceitarPedido, logoutParceiro } from "@/lib/actions/parceiro";
import { PLAN_LABELS } from "@/lib/pricing";

export const dynamic = "force-dynamic";

type PedidoDisponivel = {
  id: number;
  created_at: string;
  servico: string;
  area: number | null;
  divisoes: number | null;
  estado_superficie: string | null;
  distrito: string;
  concelho: string;
  prazo: string | null;
  notas: string | null;
  plano: string | null;
  estimated_price: number | null;
  materials_included: boolean | null;
};

type PedidoMeu = PedidoDisponivel & {
  nome: string;
  telefone: string;
  email: string;
  status: string;
};

const ESTADOS: Record<string, string> = {
  atribuido: "Atribuído", pago: "Pago", concluido: "Concluído",
};

export default async function ParceiroPedidos({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; sucesso?: string }>;
}) {
  const sp = await searchParams;
  const pro = await getProfissionalAtual();
  if (!pro) redirect("/parceiro/login");

  const admin = createAdminClient();
  const { data: publicadosData } = await admin
    .from("pedidos")
    .select("id, created_at, servico, area, divisoes, estado_superficie, distrito, concelho, prazo, notas, plano, estimated_price, materials_included")
    .eq("status", "publicado")
    .order("created_at", { ascending: false });

  const todos = (publicadosData ?? []) as PedidoDisponivel[];
  const disponiveis = todos.filter(
    (p) => p.distrito === pro.distrito || pro.concelhos.includes(p.concelho)
  );

  const { data: meusData } = await admin
    .from("pedidos")
    .select("id, created_at, servico, area, divisoes, estado_superficie, distrito, concelho, prazo, notas, plano, estimated_price, materials_included, nome, telefone, email, status")
    .eq("profissional_id", pro.id)
    .order("created_at", { ascending: false });
  const meus = (meusData ?? []) as PedidoMeu[];

  return (
    <section className="admin-main container" style={{ padding: "28px 16px 64px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ margin: "0 0 4px" }}>Olá, {pro.empresa || pro.nome}</h1>
          <p className="muted">Zona: {pro.concelhos.join(", ")} ({pro.distrito})</p>
        </div>
        <form action={logoutParceiro}>
          <button type="submit" className="btn btn-outline-navy btn-sm">Terminar sessão</button>
        </form>
      </div>

      {sp.erro === "ja_aceite" && (
        <div className="alert alert-error" style={{ marginTop: 16 }}>
          Este pedido já foi aceite por outro profissional.
        </div>
      )}
      {sp.sucesso && (
        <div className="alert alert-success" style={{ marginTop: 16 }}>
          Pedido aceite! Já pode ver os contactos do cliente em &quot;Os meus pedidos&quot;.
        </div>
      )}

      <h2 style={{ marginTop: 32, fontSize: "1.3rem" }}>Pedidos disponíveis na sua zona</h2>
      <div className="grid" style={{ gap: 14, marginTop: 12 }}>
        {disponiveis.length === 0 && <div className="card">Sem pedidos disponíveis na sua zona neste momento.</div>}
        {disponiveis.map((p) => (
          <div className="card item-card" key={p.id} style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 14 }}>
            <div>
              <strong>{p.servico}</strong> · <span className="muted">{p.area ?? "—"} m² · {p.divisoes ?? "—"} divisões</span><br />
              <span className="muted" style={{ fontSize: ".86rem" }}>{p.concelho}, {p.distrito} · Prazo: {p.prazo ?? "—"} · Superfícies: {p.estado_superficie ?? "—"}</span>
              {p.estimated_price != null && (
                <p style={{ margin: "6px 0 0" }}>
                  <strong>Estimativa ({PLAN_LABELS[p.plano as keyof typeof PLAN_LABELS] ?? p.plano}{p.materials_included ? ", c/ material" : ", s/ material"}):</strong> {p.estimated_price} €
                </p>
              )}
              {p.notas && <p className="muted" style={{ margin: "6px 0 0" }}>{p.notas}</p>}
            </div>
            <form action={aceitarPedido}>
              <input type="hidden" name="id" value={p.id} />
              <button className="btn btn-orange btn-sm" type="submit">Aceitar</button>
            </form>
          </div>
        ))}
      </div>

      <h2 style={{ marginTop: 40, fontSize: "1.3rem" }}>Os meus pedidos</h2>
      <div className="grid" style={{ gap: 14, marginTop: 12 }}>
        {meus.length === 0 && <div className="card">Ainda não aceitou nenhum pedido.</div>}
        {meus.map((p) => (
          <div className="card" key={p.id}>
            <strong>{p.servico}</strong> · <span className={`status-pill status-${p.status}`}>{ESTADOS[p.status] ?? p.status}</span><br />
            <span className="muted" style={{ fontSize: ".86rem" }}>{p.area ?? "—"} m² · {p.concelho}, {p.distrito} · Prazo: {p.prazo ?? "—"}</span><br />
            <p style={{ margin: "8px 0 0" }}><strong>Cliente:</strong> {p.nome} · {p.telefone} · {p.email}</p>
            {p.notas && <p className="muted" style={{ margin: "4px 0 0" }}>{p.notas}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
