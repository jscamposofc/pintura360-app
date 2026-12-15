import Link from "next/link";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { calcDeposit } from "@/lib/pricing";
import { exigirMembro, pode, primeiraPagina } from "@/lib/membro";
import { ESTADOS, ORDEM_ESTADOS, euros, type Estado, type Pedido } from "@/lib/admin-dados";

export const dynamic = "force-dynamic";

function desde(dias: number): string {
  return new Date(Date.now() - dias * 864e5).toISOString();
}

function relativo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const min = Math.floor(ms / 60000);
  if (min < 1) return "agora mesmo";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  return `há ${d} d`;
}

const MES_LABEL = new Intl.DateTimeFormat("pt-PT", { month: "short" });

// Segmentos do "obras por estado" — não inclui "lead" (ainda não é uma obra,
// é só um contacto a meio do questionário).
const SEGMENTOS: { estados: Estado[]; label: string; cor: string }[] = [
  { estados: ["novo", "contactado"], label: "A tratar", cor: "#1F4E9C" },
  { estados: ["publicado", "atribuido"], label: "Atribuído", cor: "#E59A2E" },
  { estados: ["pago"], label: "Reservado", cor: "#1E7E50" },
  { estados: ["concluido"], label: "Concluído", cor: "#2E3A59" },
];

export default async function AdminDashboard() {
  const membro = await exigirMembro();
  if (!pode(membro, "pedidos_ver")) redirect(primeiraPagina(membro));

  const supabase = createAdminClient();
  const [{ data: todos }, { data: recentesData }, { count: parceirosPendentes }] = await Promise.all([
    supabase.from("pedidos").select("status, estimated_price, created_at, sinal_pago_em, restante_pago_em"),
    supabase
      .from("pedidos")
      .select("id, nome, servico, concelho, status, created_at")
      .order("created_at", { ascending: false })
      .limit(8),
    pode(membro, "profissionais_gerir")
      ? supabase.from("profissionais").select("id", { count: "exact", head: true }).eq("status", "pendente")
      : Promise.resolve({ count: 0 }),
  ]);

  const geral = (todos ?? []) as Pick<Pedido, "status" | "estimated_price" | "created_at" | "sinal_pago_em" | "restante_pago_em">[];
  const recentes = (recentesData ?? []) as Pick<Pedido, "id" | "nome" | "servico" | "concelho" | "status" | "created_at">[];

  const contar = (s: Estado) => geral.filter((p) => p.status === s).length;
  const leads = contar("lead");
  const novos = contar("novo");
  const emExecucao = contar("atribuido") + contar("publicado") + contar("pago");
  const concluidos = contar("concluido");
  const totalReais = geral.length - leads;
  const taxaConclusao = totalReais > 0 ? Math.round((concluidos / totalReais) * 100) : 0;
  const corte7 = desde(7);
  const ultimos7 = geral.filter((p) => p.status !== "lead" && new Date(p.created_at).toISOString() >= corte7).length;

  const inicioMes = new Date(); inicioMes.setDate(1); inicioMes.setHours(0, 0, 0, 0);
  const isoMes = inicioMes.toISOString();
  const receitaMes = geral.reduce((soma, p) => {
    if (p.estimated_price == null) return soma;
    const { agora, depois } = calcDeposit(Number(p.estimated_price));
    let v = 0;
    if (p.sinal_pago_em && p.sinal_pago_em >= isoMes) v += agora;
    if (p.restante_pago_em && p.restante_pago_em >= isoMes) v += depois;
    return soma + v;
  }, 0);

  // Funil: contagem acumulada por etapa do pipeline (quantos pedidos já passaram por aqui ou estão mais à frente).
  const pipeline: Estado[] = ["lead", ...ORDEM_ESTADOS];
  const idxDe = (s: Estado) => pipeline.indexOf(s);
  const funil = pipeline
    .filter((s) => s !== "cancelado")
    .map((s) => ({
      estado: s,
      label: ESTADOS[s],
      total: geral.filter((p) => p.status !== "cancelado" && idxDe(p.status) >= idxDe(s)).length,
    }));
  const maxFunil = Math.max(1, funil[0]?.total ?? 1);

  // Donut "obras por estado" (exclui leads e cancelados) via conic-gradient — sem biblioteca de gráficos.
  const totalObras = geral.filter((p) => !["lead", "cancelado"].includes(p.status)).length;
  let acc = 0;
  const stops = SEGMENTOS.map((seg) => {
    const n = geral.filter((p) => (seg.estados as string[]).includes(p.status)).length;
    const pct = totalObras > 0 ? (n / totalObras) * 100 : 0;
    const from = acc;
    acc += pct;
    return { ...seg, n, from, to: acc };
  });
  const donutBg = totalObras > 0
    ? `conic-gradient(${stops.map((s) => `${s.cor} ${s.from}% ${s.to}%`).join(", ")})`
    : "var(--line)";

  // Faturação confirmada (sinal + restante pagos) nos últimos 6 meses.
  const meses = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (5 - i)); d.setHours(0, 0, 0, 0);
    const fim = new Date(d); fim.setMonth(fim.getMonth() + 1);
    return { label: MES_LABEL.format(d), inicio: d.toISOString(), fim: fim.toISOString() };
  });
  const faturacaoMeses = meses.map((m) => {
    const total = geral.reduce((soma, p) => {
      if (p.estimated_price == null) return soma;
      const { agora, depois } = calcDeposit(Number(p.estimated_price));
      let v = 0;
      if (p.sinal_pago_em && p.sinal_pago_em >= m.inicio && p.sinal_pago_em < m.fim) v += agora;
      if (p.restante_pago_em && p.restante_pago_em >= m.inicio && p.restante_pago_em < m.fim) v += depois;
      return soma + v;
    }, 0);
    return { label: m.label, total };
  });
  const maxFatura = Math.max(1, ...faturacaoMeses.map((m) => m.total));

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Olá, {membro.nome.split(" ")[0]} 👋</h1>
          <p>Aqui tem a visão geral dos pedidos, parceiros e faturação da Pintura360.</p>
        </div>
      </div>

      <div className="adm-kpis">
        <Link href="/admin/pedidos?estado=lead" className="adm-kpi lead"><span>Leads a converter</span><b>{leads}</b><small>Deram nome e telefone, não terminaram</small></Link>
        <Link href="/admin/pedidos?estado=novo" className="adm-kpi hl"><span>Novos por tratar</span><b>{novos}</b><small>{ultimos7} recebidos nos últimos 7 dias</small></Link>
        <Link href="/admin/pedidos?vista=quadro" className="adm-kpi"><span>Em execução</span><b>{emExecucao}</b><small>Publicados, atribuídos ou com sinal pago</small></Link>
        <div className="adm-kpi"><span>Receita do mês</span><b>{euros(receitaMes)}</b><small>Sinal + restante efetivamente pagos</small></div>
        <div className="adm-kpi"><span>Taxa de conclusão</span><b>{taxaConclusao}%</b><small>Concluídos sobre pedidos reais</small></div>
      </div>

      <div className="dash-grid">
        <div className="adm-card">
          <h2>Funil de pedidos</h2>
          <div className="dash-funil">
            {funil.map((f) => (
              <Link href={`/admin/pedidos?estado=${f.estado}`} className="dash-funil-row" key={f.estado}>
                <span className="dash-funil-label">{f.label}</span>
                <span className="dash-funil-bar-wrap"><span className="dash-funil-bar" style={{ width: `${(f.total / maxFunil) * 100}%` }} /></span>
                <span className="dash-funil-n">{f.total}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="adm-card">
          <h2>Receita confirmada (últimos 6 meses)</h2>
          <div className="dash-bars">
            {faturacaoMeses.map((m) => (
              <div className="dash-bar-col" key={m.label}>
                <div className="dash-bar-track"><div className="dash-bar-fill" style={{ height: `${(m.total / maxFatura) * 100}%` }} /></div>
                <small>{m.label}</small>
              </div>
            ))}
          </div>
        </div>

        <div className="adm-card">
          <h2>Obras por estado</h2>
          <div className="dash-donut-wrap">
            <div className="dash-donut" style={{ background: donutBg }}><div className="dash-donut-hole"><strong>{totalObras}</strong><small>obras</small></div></div>
            <ul className="dash-legend">
              {stops.map((s) => (
                <li key={s.label}><span className="dash-dot" style={{ background: s.cor }} />{s.label}<em>{s.n}</em></li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="dash-grid-2">
        <div className="adm-card">
          <h2>Pedidos recentes<Link href="/admin/pedidos" className="adm-card-action">Ver todos →</Link></h2>
          {recentes.length === 0 ? (
            <p className="adm-muted">Ainda não há pedidos.</p>
          ) : (
            <ul className="dash-recentes">
              {recentes.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/pedidos/${p.id}`}>
                    <div>
                      <strong>{p.nome}</strong>
                      <small>{p.concelho} · {p.servico}</small>
                    </div>
                    <div className="dash-recentes-right">
                      <span className={`pill pill-${p.status}`}>{ESTADOS[p.status] ?? p.status}</span>
                      <small>{relativo(p.created_at)}</small>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="adm-card">
          <h2>Acesso rápido</h2>
          <div className="dash-quick">
            <Link href="/admin/pedidos?estado=lead" className="btn btn-outline-navy">Ver leads a converter</Link>
            <Link href="/admin/pedidos?estado=novo" className="btn btn-outline-navy">Ver pedidos novos</Link>
            {pode(membro, "profissionais_gerir") && (
              <Link href="/admin/profissionais" className="btn btn-outline-navy">
                Parceiros por aprovar{(parceirosPendentes ?? 0) > 0 ? ` (${parceirosPendentes})` : ""}
              </Link>
            )}
            {pode(membro, "equipa_gerir") && <Link href="/admin/equipa" className="btn btn-outline-navy">Gerir equipa</Link>}
          </div>
        </div>
      </div>
    </>
  );
}
