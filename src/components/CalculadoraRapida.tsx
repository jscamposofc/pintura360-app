"use client";

import { useState } from "react";
import Link from "next/link";
import { calcPriceCategoria, PLAN_DESCRIPTIONS, type Categoria, type Plano } from "@/lib/pricing";

// Estimativa instantânea (mesma lógica de preços do assistente de orçamento).
// O botão final leva ao pedido de orçamento com as escolhas já preenchidas.
const TIPOS: { id: Categoria; label: string; servico: string }[] = [
  { id: "interior", label: "🏠 Pintura Interior", servico: "Interiores" },
  { id: "exterior", label: "🏡 Pintura Exterior", servico: "Exteriores" },
  { id: "comercial", label: "🏢 Comercial", servico: "Comercial" },
];
const PLANOS: { id: Plano; nome: string }[] = [
  { id: "essencial", nome: "🟢 Essencial" },
  { id: "recomendado", nome: "Recomendado" },
  { id: "premium", nome: "🟡 Premium" },
];
const MIN = 10;
const MAX = 400;

export default function CalculadoraRapida() {
  const [tipo, setTipo] = useState<Categoria>("interior");
  const [area, setArea] = useState(80);
  const [comMateriais, setComMateriais] = useState(true);
  const [plano, setPlano] = useState<Plano>("recomendado");

  const pct = ((area - MIN) / (MAX - MIN)) * 100;
  const servico = TIPOS.find((t) => t.id === tipo)!.servico;
  const href = `/pedido-orcamento?servico=${encodeURIComponent(servico)}&area=${area}&plano=${plano}&material=${comMateriais ? "1" : "0"}`;

  return (
    <div className="calc-card">
      <div className="calc-grid">
        <div>
          <div className="calc-group">
            <div className="calc-label">Tipo de Serviço</div>
            <div className="type-grid">
              {TIPOS.map((t) => (
                <button key={t.id} type="button" className={`type-btn ${tipo === t.id ? "active" : ""}`} onClick={() => setTipo(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="calc-group">
            <label className="calc-label" htmlFor="calc-area">Área a Pintar (m²)</label>
            <div className="area-display">{area} <span>m²</span></div>
            <input
              id="calc-area"
              type="range"
              min={MIN}
              max={MAX}
              value={area}
              onChange={(e) => setArea(Number(e.target.value))}
              className="calc-slider"
              style={{ ["--pct" as string]: `${pct}%` }}
            />
            <div className="slider-labels"><span>{MIN} m²</span><span>{MAX} m²</span></div>
            <p className="calc-help">Some as áreas de todas as paredes (e teto, se aplicável) que pretende pintar.</p>
            <p className="calc-disclaimer">
              Indique uma estimativa aproximada da área a pintar. O valor apresentado é indicativo e poderá ser ajustado após validação do serviço.
            </p>
          </div>

          <div className="calc-group" style={{ marginBottom: 0 }}>
            <div className="calc-label">Quem Fornece a Tinta?</div>
            <div className="type-grid">
              <button type="button" className={`type-btn ${comMateriais ? "active" : ""}`} onClick={() => setComMateriais(true)}>🎨 Pintura360 Fornece</button>
              <button type="button" className={`type-btn ${!comMateriais ? "active" : ""}`} onClick={() => setComMateriais(false)}>🏠 Eu Forneço</button>
            </div>
          </div>
        </div>

        <div>
          <div className="calc-label">Estimativa Instantânea</div>
          <div className="tier-list">
            {PLANOS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`tier-card ${p.id === "recomendado" ? "featured" : ""} ${plano === p.id ? "selected" : ""}`}
                onClick={() => setPlano(p.id)}
              >
                {p.id === "recomendado" && <span className="tier-badge">⭐ Mais Escolhido</span>}
                <span className="tier-top">
                  <span className="tier-name">{p.nome}</span>
                  <span className="tier-price">{calcPriceCategoria(tipo, area, p.id, comMateriais)}<small> €</small></span>
                </span>
                <span className="tier-desc">{PLAN_DESCRIPTIONS[p.id]}</span>
              </button>
            ))}
          </div>
          <Link href={href} className="btn btn-orange btn-block" style={{ marginTop: 18, borderRadius: 10 }}>
            Pedir Orçamento em 2 Minutos
          </Link>
          <p className="calc-note">Sem compromisso · Leva menos de 2 minutos</p>
        </div>
      </div>
    </div>
  );
}
