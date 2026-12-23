"use client";

// Calculadora + questionário de 9 passos + confirmação/pagamento + sucesso.
// Layout, textos e regras portados do site original (pintura360.pt). A
// diferença: o pedido passa a ser gravado no Supabase (com as fotografias)
// e a referência P360 é gerada no servidor.

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  AREA_MAX, AREA_MIN, MIN_BILLABLE_AREA, PLANOS, SERVICE_LABELS, calcDeposit, calcPrice, getBillableArea,
  type Materiais, type Plano, type TipoServico,
} from "@/lib/pricing";
import {
  CONCELHOS, CONDICAO_GRAVE, CONDICOES, DIVISOES, ELEVADOR, OCUPACOES, PRAZOS, waLink,
  type DivisaoKey,
} from "@/lib/opcoes";
import { confirmarFotos, criarPedido, guardarPreferenciasPagamento, registarLead } from "@/lib/actions/pedidos";
import { criarCheckoutSinal } from "@/lib/actions/pagamentos";
import { createBrowserClient } from "@/lib/supabase/browser";
import { BUCKET_FOTOS } from "@/lib/storage";
import { downloadPlanPDF, downloadQuotePDF, type ResumoPedido } from "@/lib/pdf";

const TOTAL_STEPS = 9;
const MIN_PHOTOS_RECOMMENDED = 3;
const MAX_PHOTOS = 12;
const MAX_PHOTO_SIZE = 10 * 1024 * 1024;
const PENDING_KEY = "p360_pending_lead";
// Rascunho do questionário, para não se perder o progresso ao recarregar a
// página por engano. Fica em sessionStorage (não localStorage) de propósito:
// não deve sobreviver a uma sessão de navegador diferente, só a um
// recarregamento/engano dentro da mesma aba.
const WIZARD_DRAFT_KEY = "p360_wizard_draft";
const PINTURA360_IBAN = process.env.NEXT_PUBLIC_PINTURA360_IBAN ?? "";

const TIER_LABELS_PT: Record<Plano, string> = { essencial: "🟢 Essencial", recomendado: "⭐ Recomendado", premium: "🟡 Premium" };

type Foto = { file: File; url: string };
type Fase = "slider" | "wizard" | "confirm" | "success";
type Registo = ResumoPedido & { id: number; prazo: string; telefone: string; divisoes: Record<string, number> };

const emptyRooms = () => Object.fromEntries(DIVISOES.map((d) => [d.key, 0])) as Record<DivisaoKey, number>;

// Campos do questionário gravados em sessionStorage para recuperar o
// progresso. Não inclui fotografias (não podem ser guardadas assim) nem os
// dados da fase de confirmação/pagamento (essa fase já tem o pedido gravado
// no servidor, com a referência P360).
type WizardDraft = {
  step: number;
  tipo: TipoServico;
  materiais: Materiais;
  area: number;
  rooms: Record<DivisaoKey, number>;
  codigoPostal: string;
  localidade: string;
  morada: string;
  andar: string;
  elevador: string;
  prazo: string;
  dataPreferencial: string;
  condicao: string;
  ocupacao: string;
  nome: string;
  email: string;
  telefone: string;
  privacy: boolean;
  marketing: boolean;
  plano: Plano | null;
  leadId: number | null;
};

// Reduz as fotografias do telemóvel (até ~1920px, JPEG) antes do envio.
async function comprimir(file: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const escala = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * escala);
    canvas.height = Math.round(bmp.height * escala);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.82));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

function mensagemWhatsApp(r: Registo): string {
  const rooms = Object.entries(r.divisoes).filter(([, v]) => v > 0).map(([k, v]) => `${v}x ${k}`).join(", ") || "não especificado";
  return [
    "Olá! Pedido de orçamento via Pintura360.",
    "",
    `Referência: ${r.referencia}`,
    `Nome: ${r.nome}`,
    `Telefone: ${r.telefone}`,
    `Serviço: ${SERVICE_LABELS[r.tipo]}`,
    `Divisões: ${rooms}`,
    `Área faturável: ${r.areaFaturavel} m²`,
    `Plano: ${r.plano} — ${r.preco} €`,
    `Localização: ${r.localidade || "não indicada"}`,
  ].join("\n");
}

export default function Orcamento() {
  const [fase, setFase] = useState<Fase>("slider");

  // Fase 0 — slider rápido
  const [tipo, setTipo] = useState<TipoServico>("interior");
  const [materiais, setMateriais] = useState<Materiais>("pintura360");
  const [quickTier, setQuickTier] = useState<Plano>("recomendado");
  const [area, setArea] = useState(80);

  // Questionário
  const [step, setStep] = useState(1);
  const [erroStep, setErroStep] = useState<number | null>(null);
  const [rooms, setRooms] = useState(emptyRooms);
  const [codigoPostal, setCodigoPostal] = useState("");
  const [localidade, setLocalidade] = useState("");
  const [morada, setMorada] = useState("");
  const [andar, setAndar] = useState("");
  const [elevador, setElevador] = useState("Sim");
  const [prazo, setPrazo] = useState("");
  const [dataPreferencial, setDataPreferencial] = useState("");
  const [condicao, setCondicao] = useState("");
  const [ocupacao, setOcupacao] = useState("");
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [privacy, setPrivacy] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [website, setWebsite] = useState("");
  const [plano, setPlano] = useState<Plano | null>(null);
  const [restaurado, setRestaurado] = useState(false);
  // Id do "lead" gravado assim que o 1º passo (contacto) fica válido —
  // reaproveitado para completar a mesma linha ao submeter o pedido.
  const [leadId, setLeadId] = useState<number | null>(null);

  // Envio
  const [aEnviar, setAEnviar] = useState(false);
  const [estadoEnvio, setEstadoEnvio] = useState("");
  const [erroEnvio, setErroEnvio] = useState("");
  const [registo, setRegisto] = useState<Registo | null>(null);
  const [fotosFalhadas, setFotosFalhadas] = useState(0);

  // Confirmação / pagamento
  const [nifAberto, setNifAberto] = useState(false);
  const [nif, setNif] = useState("");
  const [metodo, setMetodo] = useState("mbway");
  const [aProcessarPagamento, setAProcessarPagamento] = useState(false);
  const [erroPagamento, setErroPagamento] = useState("");
  const [pagamentoCancelado, setPagamentoCancelado] = useState(false);

  const photoInput = useRef<HTMLInputElement>(null);
  const nifInput = useRef<HTMLInputElement>(null);
  const comMateriais = materiais === "pintura360";
  const areaFaturavel = getBillableArea(area);

  const scrollTopo = () => document.getElementById("orcamento")?.scrollIntoView({ behavior: "instant", block: "start" });

  // Regresso da Stripe: ?paid=1 (sucesso) mostra o ecrã de sucesso; ?paid=0
  // (cliente cancelou o checkout) volta à confirmação com aviso para tentar
  // de novo, sem perder o pedido já registado.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paid = params.get("paid");
    if (paid !== "1" && paid !== "0") return;
    const t = setTimeout(() => {
      try {
        const stored = localStorage.getItem(PENDING_KEY);
        if (stored) {
          setRegisto(JSON.parse(stored) as Registo);
          if (paid === "1") {
            localStorage.removeItem(PENDING_KEY);
            setFase("success");
          } else {
            setPagamentoCancelado(true);
            setFase("confirm");
          }
          setTimeout(scrollTopo, 50);
        }
      } catch {
        /* ignorado */
      }
      window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => () => fotos.forEach((f) => URL.revokeObjectURL(f.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Restaura o progresso do questionário, se houver um rascunho guardado
  // (ex.: a página foi recarregada por engano a meio do preenchimento).
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("paid") === "1" || params.get("paid") === "0") return; // está a regressar do pagamento (sucesso ou cancelado) — não aplicável
      const raw = sessionStorage.getItem(WIZARD_DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as Partial<WizardDraft>;
      if (!d || typeof d.step !== "number" || d.step < 1) return;
      // Restauração única de um rascunho salvo ao montar o componente (não é
      // sincronização contínua com um sistema externo) — suprime o aviso.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (d.tipo) setTipo(d.tipo);
      if (d.materiais) setMateriais(d.materiais);
      if (typeof d.area === "number") setArea(d.area);
      if (d.rooms) setRooms((r) => ({ ...r, ...d.rooms }));
      setCodigoPostal(d.codigoPostal ?? "");
      setLocalidade(d.localidade ?? "");
      setMorada(d.morada ?? "");
      setAndar(d.andar ?? "");
      if (d.elevador) setElevador(d.elevador);
      setPrazo(d.prazo ?? "");
      setDataPreferencial(d.dataPreferencial ?? "");
      setCondicao(d.condicao ?? "");
      setOcupacao(d.ocupacao ?? "");
      setNome(d.nome ?? "");
      setEmail(d.email ?? "");
      setTelefone(d.telefone ?? "");
      setPrivacy(!!d.privacy);
      setMarketing(!!d.marketing);
      setPlano(d.plano ?? null);
      if (typeof d.leadId === "number") setLeadId(d.leadId);
      setStep(Math.min(d.step, TOTAL_STEPS));
      setFase("wizard");
      setRestaurado(true);
    } catch {
      /* ignorado — sem rascunho válido, começa do zero normalmente */
    }
  }, []);

  // Grava o progresso do questionário a cada alteração, enquanto o utilizador
  // está no questionário (fase "wizard"). É limpo depois de um envio bem
  // sucedido (em submeter()) ou ao escolher "Recomeçar".
  useEffect(() => {
    if (fase !== "wizard") return;
    const draft: WizardDraft = {
      step, tipo, materiais, area, rooms, codigoPostal, localidade, morada, andar,
      elevador, prazo, dataPreferencial, condicao, ocupacao, nome, email, telefone,
      privacy, marketing, plano, leadId,
    };
    try { sessionStorage.setItem(WIZARD_DRAFT_KEY, JSON.stringify(draft)); } catch { /* ignorado */ }
  }, [
    fase, step, tipo, materiais, area, rooms, codigoPostal, localidade, morada, andar,
    elevador, prazo, dataPreferencial, condicao, ocupacao, nome, email, telefone,
    privacy, marketing, plano, leadId,
  ]);

  // "Recomeçar": descarta o rascunho e volta ao estado inicial do questionário.
  function recomecarWizard() {
    try { sessionStorage.removeItem(WIZARD_DRAFT_KEY); } catch { /* ignorado */ }
    setRestaurado(false);
    setStep(1);
    setRooms(emptyRooms());
    setCodigoPostal(""); setLocalidade(""); setMorada(""); setAndar(""); setElevador("Sim");
    setPrazo(""); setDataPreferencial(""); setCondicao(""); setOcupacao("");
    setNome(""); setEmail(""); setTelefone(""); setPrivacy(false); setMarketing(false);
    setPlano(null);
    setLeadId(null);
    setFase("slider");
  }

  function startFullWizard() {
    setPlano(quickTier);
    setStep(1);
    setFase("wizard");
  }

  function validar(n: number): boolean {
    let ok = true;
    if (n === 1) {
      const emailOk = email.trim() === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
      const telDigitos = telefone.replace(/\D/g, "");
      const telefoneOk = telDigitos.length >= 9 && telDigitos.length <= 15 && !/^(\d)\1+$/.test(telDigitos);
      ok = nome.trim().length >= 2 && telefoneOk && emailOk && privacy;
    } else if (n === 5) ok = !!prazo;
    else if (n === 6) ok = !!condicao;
    else if (n === 7) ok = !!ocupacao;
    else if (n === 9) ok = !!plano;
    setErroStep(ok ? null : n);
    return ok;
  }

  function seguinte() {
    if (!validar(step)) return;
    if (step === 1) {
      // Nome+telefone válidos: grava (ou atualiza) um "lead" no admin, mesmo
      // que o cliente acabe por não terminar o questionário. Não bloqueia o
      // avanço — corre em segundo plano.
      registarLead(leadId, {
        tipo, area, materiais, divisoes: rooms,
        codigoPostal, localidade, morada, andar, elevador,
        prazo, dataPreferencial, condicao, ocupacao,
        nome, email, telefone,
        consentPrivacidade: privacy, consentMarketing: marketing,
      }).then((r) => { if (r.ok) setLeadId(r.id); }).catch(() => { /* ignorado — não bloqueia o questionário */ });
    }
    setStep((s) => Math.min(s + 1, TOTAL_STEPS));
  }
  function anterior() {
    setErroStep(null);
    if (step === 1) {
      setFase("slider");
      return;
    }
    setStep((s) => Math.max(s - 1, 1));
  }

  function adicionarFotos(e: React.ChangeEvent<HTMLInputElement>) {
    const novas: Foto[] = [];
    for (const file of Array.from(e.target.files ?? [])) {
      if (!file.type.startsWith("image/")) { alert(`"${file.name}" não é uma imagem válida.`); continue; }
      if (file.size > MAX_PHOTO_SIZE) { alert(`"${file.name}" excede o tamanho máximo de 10MB.`); continue; }
      novas.push({ file, url: URL.createObjectURL(file) });
    }
    e.target.value = "";
    setFotos((prev) => {
      const todas = [...prev, ...novas];
      if (todas.length > MAX_PHOTOS) alert(`Pode enviar até ${MAX_PHOTOS} fotografias.`);
      todas.slice(MAX_PHOTOS).forEach((f) => URL.revokeObjectURL(f.url));
      return todas.slice(0, MAX_PHOTOS);
    });
  }
  function removerFoto(idx: number) {
    setFotos((prev) => {
      URL.revokeObjectURL(prev[idx].url);
      return prev.filter((_, i) => i !== idx);
    });
  }

  async function submeter(e: React.FormEvent) {
    e.preventDefault();
    if (aEnviar || !validar(TOTAL_STEPS) || !plano) return;
    setAEnviar(true);
    setErroEnvio("");
    setEstadoEnvio("A registar o seu pedido…");

    try {
      const blobs = await Promise.all(fotos.map((f) => comprimir(f.file)));
      const res = await criarPedido({
        tipo, area, materiais, plano,
        divisoes: rooms,
        codigoPostal, localidade, morada, andar, elevador,
        prazo, dataPreferencial, condicao, ocupacao,
        nome, email, telefone,
        consentPrivacidade: privacy, consentMarketing: marketing,
        numFotos: blobs.length,
        fotoTipos: blobs.map((b) => b.type),
        website,
        leadId,
      });
      if (!res.ok) {
        setErroEnvio(res.erro);
        setAEnviar(false);
        return;
      }

      let falhadas = 0;
      if (res.uploads.length) {
        const sb = createBrowserClient();
        for (let i = 0; i < res.uploads.length; i++) {
          setEstadoEnvio(`A enviar fotografias (${i + 1} de ${res.uploads.length})…`);
          const u = res.uploads[i];
          const { error } = await sb.storage.from(BUCKET_FOTOS).uploadToSignedUrl(u.path, u.token, blobs[i], {
            contentType: blobs[i].type || "image/jpeg",
          });
          if (error) falhadas++;
        }
        await confirmarFotos(res.id, res.referencia);
      }
      falhadas += Math.max(0, blobs.length - res.uploads.length);

      const r: Registo = {
        id: res.id,
        referencia: res.referencia,
        nome: nome.trim(),
        telefone: telefone.trim(),
        tipo,
        area,
        areaFaturavel: res.areaFaturavel,
        condicao,
        ocupacao,
        comMateriais,
        localidade: localidade.trim(),
        plano,
        preco: res.precoEstimado,
        prazo,
        divisoes: Object.fromEntries(Object.entries(rooms).filter(([, v]) => v > 0)),
      };
      try { localStorage.setItem(PENDING_KEY, JSON.stringify(r)); } catch { /* ignorado */ }
      try { sessionStorage.removeItem(WIZARD_DRAFT_KEY); } catch { /* ignorado */ }
      setRegisto(r);
      setFotosFalhadas(falhadas);
      setFase("confirm");
      setTimeout(scrollTopo, 30);
    } catch (err) {
      console.error(err);
      setErroEnvio("Não foi possível registar o pedido. Verifique a ligação à internet e tente novamente.");
    } finally {
      setAEnviar(false);
      setEstadoEnvio("");
    }
  }

  async function aoPagar() {
    if (!registo || aProcessarPagamento) return;
    setErroPagamento("");
    setPagamentoCancelado(false);
    setAProcessarPagamento(true);
    try {
      await guardarPreferenciasPagamento(registo.id, registo.referencia, nif, metodo);
      if (metodo === "transferencia") {
        setFase("success");
        setTimeout(scrollTopo, 30);
        return;
      }
      const r = await criarCheckoutSinal(registo.id, registo.referencia);
      if (!r.ok) {
        setErroPagamento(r.erro);
        return;
      }
      window.location.href = r.url;
    } catch (err) {
      console.error(err);
      setErroPagamento("Não foi possível iniciar o pagamento. Tente novamente.");
    } finally {
      setAProcessarPagamento(false);
    }
  }

  const pct = ((area - AREA_MIN) / (AREA_MAX - AREA_MIN)) * 100;
  const deposito = registo ? calcDeposit(registo.preco) : { agora: 0, depois: 0 };
  const stepCls = (n: number, extra = "") =>
    `wiz-step${extra}${step === n ? " active" : ""}${erroStep === n ? " error" : ""}`;

  return (
    <>
      {/* ===================== FASE 0 — SLIDER RÁPIDO ===================== */}
      <div className={`calc-phase${fase === "slider" ? " active" : ""}`} id="sliderPhase">
        <div className="calc-grid">
          <div className="calc-controls">
            <div className="calc-group">
              <div className="calc-label">Tipo de Serviço</div>
              <div className="type-grid">
                {([["interior", "🏠 Pintura Interior"], ["exterior", "🏡 Pintura Exterior"], ["comercial", "🏢 Comercial"]] as const).map(([t, l]) => (
                  <button key={t} type="button" className={`type-btn${tipo === t ? " active" : ""}`} onClick={() => setTipo(t)}>{l}</button>
                ))}
              </div>
            </div>

            <div className="calc-group" style={{ marginBottom: 0 }}>
              <div className="calc-label">Área a Pintar (m²)</div>
              <div className="area-display">{area} <span>m²</span></div>
              <input
                type="range" min={AREA_MIN} max={AREA_MAX} value={area} className="calc-slider"
                style={{ "--pct": pct + "%" } as React.CSSProperties}
                onChange={(e) => setArea(parseInt(e.target.value) || 80)}
                aria-label="Área a pintar em metros quadrados"
              />
              <div className="slider-labels"><span>{AREA_MIN} m²</span><span>{AREA_MAX} m²</span></div>
              <p className="wiz-sub" style={{ margin: "14px 0 0" }}>Some as áreas de todas as paredes (e teto, se aplicável) que pretende pintar.</p>
              <p className="calc-disclaimer">Indique uma estimativa aproximada da área a pintar. O valor apresentado é indicativo e poderá ser ajustado após validação do serviço.</p>
            </div>

            <div className="calc-group" style={{ marginBottom: 0, marginTop: 26 }}>
              <div className="calc-label">Quem Fornece a Tinta?</div>
              <div className="type-grid">
                <button type="button" className={`type-btn${materiais === "pintura360" ? " active" : ""}`} onClick={() => setMateriais("pintura360")}>🎨 Pintura360 Fornece</button>
                <button type="button" className={`type-btn${materiais === "cliente" ? " active" : ""}`} onClick={() => setMateriais("cliente")}>🏠 Eu Forneço</button>
              </div>
            </div>
          </div>

          <div className="calc-results">
            <div className="results-header">Estimativa Instantânea</div>
            {PLANOS.map((p) => (
              <div
                key={p}
                className={`tier-card${p === "recomendado" ? " featured" : ""}${quickTier === p ? " selected" : ""}`}
                onClick={() => setQuickTier(p)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setQuickTier(p)}
              >
                <div className="tier-top">
                  <div className="tier-name">{p === "essencial" ? "🟢 Essencial" : p === "premium" ? "🟡 Premium" : "Recomendado"}</div>
                  <div className="tier-price">{calcPrice(tipo, area, p, comMateriais)}<span> €</span></div>
                </div>
                <div className="tier-desc">
                  {p === "essencial" ? "Acabamento standard, indicado para renovações rápidas." : p === "recomendado" ? "Melhor relação qualidade/preço, com acabamento cuidado." : "Acabamento superior, tintas premium."}
                </div>
              </div>
            ))}
            <div className="calc-cta">
              <button type="button" className="btn btn-orange" style={{ width: "100%" }} onClick={startFullWizard}>Pedir confirmação do orçamento →</button>
              <p className="calc-note">Sem compromisso · A estimativa leva menos de 2 minutos</p>
            </div>
          </div>
        </div>
      </div>

      {/* ===================== FASE 1 — QUESTIONÁRIO COMPLETO ===================== */}
      <div className={`calc-phase${fase === "wizard" ? " active" : ""}${step === TOTAL_STEPS ? " wizard-wide" : ""}`} id="wizardPhase">
        {restaurado && (
          <div className="wiz-restore-banner">
            <span>Continuamos de onde parou, no passo {step} de {TOTAL_STEPS}.</span>
            <button type="button" onClick={recomecarWizard}>Recomeçar</button>
          </div>
        )}
        <div className="wiz-progress">
          <div className="wiz-progress-bar"><div className="wiz-progress-fill" style={{ width: (step / TOTAL_STEPS) * 100 + "%" }} /></div>
          <span className="wiz-progress-label">Passo {step} de {TOTAL_STEPS}</span>
        </div>

        <form id="quoteWizard" noValidate onSubmit={submeter}>
          {/* Campo-armadilha anti-spam: invisível para pessoas */}
          <div aria-hidden="true" style={{ position: "absolute", left: -10000, width: 1, height: 1, overflow: "hidden" }}>
            <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
          </div>

          {/* STEP 1 — CONTACTO */}
          <div className={stepCls(1)}>
            <p className="wiz-kicker">1. Contacto</p>
            <h3>Os seus dados</h3>
            <div className="field"><label htmlFor="nome">Nome completo <span className="req">*</span></label><input id="nome" type="text" autoComplete="name" placeholder="O seu nome completo" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
            <div className="field"><label htmlFor="email">Email <span className="opt">(opcional)</span></label><input id="email" type="email" autoComplete="email" placeholder="o.seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div className="field"><label htmlFor="tel">Telefone <span className="req">*</span></label><input id="tel" type="tel" autoComplete="tel" placeholder="+351 ___ ___ ___" value={telefone} onChange={(e) => setTelefone(e.target.value)} /></div>
            <div className="consent-block">
              <label className="consent-row">
                <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
                <span>Li e aceito a <a href="/privacidade" target="_blank">Política de Privacidade</a> e compreendo como os meus dados serão utilizados para gerir o meu pedido. <span className="req">*</span></span>
              </label>
              <label className="consent-row">
                <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
                <span>Aceito receber comunicações comerciais e novidades da Pintura360 (opcional).</span>
              </label>
            </div>
            <p className="wiz-error">Por favor, preencha nome, telefone válido e aceite a Política de Privacidade.</p>
          </div>

          {/* STEP 2 — CONFIRMAÇÃO DE ÁREA */}
          <div className={stepCls(2)}>
            <p className="wiz-kicker">2. Confirmação</p>
            <h3>Área a pintar</h3>
            <div className="area-confirm-box">
              <div className="area-confirm-row"><span>Área indicada</span><strong>{area} m²</strong></div>
              <div className="area-confirm-row highlight"><span>Área faturável</span><strong>{areaFaturavel} m²</strong></div>
            </div>
            {area < MIN_BILLABLE_AREA && (
              <p className="min-area-note">A área indicada é inferior à área mínima de serviço. Para este tipo de intervenção, aplicamos uma área mínima faturável de <strong>{MIN_BILLABLE_AREA} m²</strong>.</p>
            )}
          </div>

          {/* STEP 3 — DIVISÕES */}
          <div className={stepCls(3)}>
            <p className="wiz-kicker">3. Divisões</p>
            <h3>Que divisões pretende pintar?</h3>
            <p className="wiz-sub">Inclua apenas as divisões que pretende pintar.</p>
            <p className="calc-disclaimer">Esta informação ajuda-nos a compreender melhor o trabalho e a preparar a validação do pedido.</p>
            <div className="counter-list">
              {DIVISOES.map((d) => (
                <div className="counter-row" key={d.key}>
                  <span className="counter-label">{d.label}</span>
                  <div className="counter-control">
                    <button type="button" aria-label={`Menos ${d.label}`} onClick={() => setRooms((r) => ({ ...r, [d.key]: Math.max(0, r[d.key] - 1) }))}>–</button>
                    <span>{rooms[d.key]}</span>
                    <button type="button" aria-label={`Mais ${d.label}`} onClick={() => setRooms((r) => ({ ...r, [d.key]: Math.min(50, r[d.key] + 1) }))}>+</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* STEP 4 — LOCALIZAÇÃO */}
          <div className={stepCls(4)}>
            <p className="wiz-kicker">4. Localização</p>
            <h3>Onde é o projeto?</h3>
            <div className="field-row-2">
              <div className="field"><label htmlFor="cp">Código Postal</label><input id="cp" type="text" inputMode="numeric" placeholder="0000-000" maxLength={8} value={codigoPostal} onChange={(e) => setCodigoPostal(e.target.value)} /></div>
              <div className="field">
                <label htmlFor="loc">Localidade</label>
                <input id="loc" type="text" placeholder="Ex. Lisboa" list="p360-concelhos" value={localidade} onChange={(e) => setLocalidade(e.target.value)} />
                <datalist id="p360-concelhos">{Object.keys(CONCELHOS).map((c) => <option key={c} value={c} />)}</datalist>
              </div>
            </div>
            <div className="field"><label htmlFor="morada">Morada</label><input id="morada" type="text" placeholder="Rua, número" value={morada} onChange={(e) => setMorada(e.target.value)} /></div>
            <div className="field-row-2">
              <div className="field"><label htmlFor="andar">Andar</label><input id="andar" type="text" placeholder="Ex. 3º Esq." value={andar} onChange={(e) => setAndar(e.target.value)} /></div>
              <div className="field">
                <label htmlFor="elev">Existe elevador?</label>
                <select id="elev" value={elevador} onChange={(e) => setElevador(e.target.value)}>
                  {ELEVADOR.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>
            <p className="privacy-note">🔒 A sua morada é um dado pessoal e nunca é exibida publicamente — só é partilhada com o profissional quando o trabalho lhe for atribuído.</p>
          </div>

          {/* STEP 5 — CALENDÁRIO */}
          <div className={stepCls(5)}>
            <p className="wiz-kicker">5. Calendário</p>
            <h3>Quando pretende realizar o serviço? <span className="req">*</span></h3>
            <div className="choice-grid">
              {PRAZOS.map((p) => (
                <label className="choice-pill" key={p.value}>
                  <input type="radio" name="prazo" value={p.value} checked={prazo === p.value} onChange={() => setPrazo(p.value)} />
                  <span>{p.label}</span>
                </label>
              ))}
            </div>
            <div className="field" style={{ marginTop: 20 }}>
              <label htmlFor="dataPref">Data preferencial (opcional)</label>
              <input id="dataPref" type="date" value={dataPreferencial} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDataPreferencial(e.target.value)} />
              <p className="privacy-note">📅 Esta é a data que prefere — ainda não é uma reserva confirmada. Vamos entrar em contacto para validar a disponibilidade antes de confirmar definitivamente.</p>
            </div>
            <p className="wiz-error">Por favor, selecione uma opção.</p>
          </div>

          {/* STEP 6 — ESTADO DAS SUPERFÍCIES */}
          <div className={stepCls(6)}>
            <p className="wiz-kicker">6. Estado</p>
            <h3>Como estão as superfícies? <span className="req">*</span></h3>
            <div className="state-list">
              {CONDICOES.map((c) => (
                <label className="state-card" key={c.value}>
                  <input type="radio" name="condicao" value={c.value} checked={condicao === c.value} onChange={() => setCondicao(c.value)} />
                  <span className="state-title">{c.title}</span>
                  <span className="state-desc">{c.desc}</span>
                </label>
              ))}
            </div>
            {condicao === CONDICAO_GRAVE && (
              <div className="severe-warning">⚠️ O seu projeto necessita de análise pela nossa equipa antes de ser possível confirmar uma estimativa final. Pode continuar — vamos entrar em contacto para avaliar em detalhe.</div>
            )}
            <p className="wiz-error">Por favor, selecione o estado das superfícies.</p>
          </div>

          {/* STEP 7 — OCUPAÇÃO */}
          <div className={stepCls(7)}>
            <p className="wiz-kicker">7. Ocupação</p>
            <h3>Como se encontra o imóvel? <span className="req">*</span></h3>
            <div className="state-list">
              {OCUPACOES.map((o) => (
                <label className="state-card" key={o.value}>
                  <input type="radio" name="ocupacao" value={o.value} checked={ocupacao === o.value} onChange={() => setOcupacao(o.value)} />
                  <span className="state-title">{o.title}</span>
                </label>
              ))}
            </div>
            <p className="wiz-error">Por favor, selecione uma opção.</p>
          </div>

          {/* STEP 8 — FOTOGRAFIAS */}
          <div className={stepCls(8)}>
            <p className="wiz-kicker">8. Fotografias</p>
            <h3>Ajude-nos a conhecer melhor o espaço</h3>
            <p className="wiz-sub">Idealmente: uma fotografia geral, outra perspetiva, e detalhes importantes. Pedimos pelo menos 3 fotografias.</p>
            <input ref={photoInput} type="file" accept="image/*" multiple style={{ display: "none" }} onChange={adicionarFotos} />
            <button type="button" className="btn btn-outline-navy" onClick={() => photoInput.current?.click()}>📷 + Adicionar Fotografias</button>
            <div className="photo-grid">
              {fotos.map((f, idx) => (
                <div className="photo-thumb" key={f.url}>
                  <img src={f.url} alt={`Fotografia ${idx + 1}`} />
                  <button type="button" aria-label="Remover fotografia" onClick={() => removerFoto(idx)}>×</button>
                </div>
              ))}
            </div>
            <p className="photo-note">{fotos.length} de {MIN_PHOTOS_RECOMMENDED} fotografias recomendadas adicionadas.</p>
          </div>

          {/* STEP 9 — PLANOS */}
          <div className={stepCls(9, " wiz-step-wide")}>
            <p className="wiz-kicker">9. As suas propostas</p>
            <h3>As suas 3 propostas, prontas.</h3>
            <p className="wiz-sub">Construídas a partir do que nos disse sobre o projeto — escolha a que melhor se ajusta ao que procura.</p>

            <div className="plans-grid">
              {PLANOS.map((p) => {
                const preco = calcPrice(tipo, area, p, comMateriais);
                const featured = p === "recomendado";
                return (
                  <div key={p} className={`plan-card${featured ? " plan-featured" : ""}${plano === p ? " selected" : ""}`} onClick={() => { setPlano(p); setErroStep(null); }}>
                    {featured && <div className="plan-flag">A opção mais equilibrada</div>}
                    <div className="plan-tag">{p === "essencial" ? "Essencial" : p === "recomendado" ? "Recomendado" : "Premium"}</div>
                    <p className="plan-tagline">
                      {p === "essencial" ? "Pintura funcional, cuidado essencial." : p === "recomendado" ? "Preparação cuidada, acabamento reforçado." : "Cuidado máximo, do início ao fim."}
                    </p>
                    <div className="plan-price"><span>{preco}</span><span className="plan-price-suffix"> € · IVA incluído</span></div>
                    <ul className="plan-features">
                      {(p === "essencial"
                        ? [
                            "Proteção das áreas principais",
                            "Tinta branca, acabamento standard",
                            "2 demãos",
                            "Início do trabalho em 48h",
                            "Limpeza da área de trabalho no final",
                          ]
                        : p === "recomendado"
                          ? [
                              "Proteção completa do espaço — chão, mobília e superfícies",
                              "Cor à escolha",
                              "Correção de pequenas imperfeições",
                              "Acabamento melhorado",
                              "2 demãos",
                              "Início do trabalho em 48h",
                              "Limpeza da área de trabalho no final",
                            ]
                          : [
                              "Proteção completa do espaço — chão, mobília e superfícies",
                              "Cor à escolha",
                              "Reparações maiores incluídas",
                              "Tinta de gama premium",
                              "Acompanhamento por profissional sénior",
                              "3 demãos",
                              "Início do trabalho em 48h",
                              "Limpeza da área de trabalho no final",
                            ]
                      ).map((f) => <li key={f}>{f}</li>)}
                    </ul>
                    <button type="button" className={`btn ${featured ? "btn-orange" : "btn-outline-navy"} plan-select-btn`}>
                      {plano === p ? "✓ Escolhido" : `Escolher ${p === "essencial" ? "Essencial" : p === "recomendado" ? "Recomendado" : "Premium"}`}
                    </button>
                    <button
                      type="button" className="plan-pdf-link"
                      onClick={(e) => { e.stopPropagation(); void downloadPlanPDF({ tipo, area, plano: p, comMateriais, preco }); }}
                    >↓ Descarregar PDF</button>
                  </div>
                );
              })}
            </div>
            <p className="wiz-error">Por favor, escolha um plano.</p>

            <p className="price-disclaimer">
              Valores estimados, com IVA incluído. A estimativa baseia-se na área e nas opções indicadas e pode ser ajustada após validação do pedido (fotografias ou visita técnica). O preço final é sempre confirmado consigo antes da reserva da data — sem compromisso até lá.
            </p>
            <p className="price-disclaimer">
              Os três planos diferem no nível de preparação, acabamento e materiais. O detalhe do que está incluído (preparação, reparações, demãos, tinta, limpeza) é confirmado na proposta final, antes da reserva.
            </p>

            <div className="compare-table-wrap">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th>O que está incluído</th>
                    <th>Essencial</th>
                    <th>Recomendado</th>
                    <th>Premium</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>Proteção do espaço</td><td>Áreas principais</td><td>Completa — chão, mobília e superfícies</td><td>Completa — chão, mobília e superfícies</td></tr>
                  <tr><td>Cor</td><td>Branco</td><td>À escolha</td><td>À escolha</td></tr>
                  <tr><td>Correção de imperfeições</td><td>—</td><td>Pequenas imperfeições</td><td>Reparações maiores incluídas</td></tr>
                  <tr><td>Tinta</td><td>Acabamento standard</td><td>Acabamento melhorado</td><td>Gama premium</td></tr>
                  <tr><td>Demãos</td><td>2</td><td>2</td><td>3</td></tr>
                  <tr><td>Acompanhamento</td><td>—</td><td>—</td><td>Profissional sénior</td></tr>
                  <tr><td>Início do trabalho</td><td>Até 48h</td><td>Até 48h</td><td>Até 48h</td></tr>
                  <tr><td>Limpeza final</td><td>Incluída</td><td>Incluída</td><td>Incluída</td></tr>
                  <tr><td>Garantia do profissional parceiro</td><td>2 anos</td><td>2 anos</td><td>2 anos</td></tr>
                </tbody>
              </table>
            </div>

            <div className="klarna-box">
              <span className="klarna-logo"><Image src="/site/klarna.png" alt="Klarna" className="klarna-logo-img" width={3222} height={1566} /></span>
              <div>
                <strong>Pague o sinal em prestações</strong>
                <p>Não quer pagar tudo de uma vez? Com a Klarna pode dividir o valor da reserva — disponível na etapa de pagamento.</p>
              </div>
            </div>

            <p className="stripe-badge-line">🔒 Pagamento processado com segurança pela <Image src="/site/stripe.png" alt="Stripe" className="stripe-inline-logo" width={1500} height={625} /> · Dados encriptados de ponta a ponta</p>

            <div className="payment-info-box">
              <div className="calc-label">Como funciona o pagamento</div>
              <div className="payment-split">
                <div className="payment-split-item"><strong>50%</strong><span>Ao confirmar a reserva, depois de validarmos a disponibilidade e o preço final consigo (reembolsável até 48h antes do início)</span></div>
                <div className="payment-split-item"><strong>50%</strong><span>Só depois de confirmar que está satisfeito com o resultado</span></div>
              </div>
            </div>

            <div className="guarantee-box">
              <div className="guarantee-icon">🛡️</div>
              <div>
                <strong>Sem risco para si.</strong>
                <p>Se algo não correr como esperado, a Pintura360 intervém para resolver a situação ou substituir o profissional — sem custo adicional para si.</p>
              </div>
            </div>

            <div className="contact-cta-box">
              <div>
                <strong>Prefere esclarecer dúvidas antes de decidir?</strong>
                <p>Estamos disponíveis para o ajudar a escolher o plano certo para o seu espaço.</p>
              </div>
              <div className="contact-cta-actions">
                <a href={waLink("Olá! Tenho dúvidas sobre os planos da Pintura360 antes de decidir.")} target="_blank" rel="noopener noreferrer" className="btn btn-orange">Falar no WhatsApp</a>
              </div>
            </div>

            <div className="next-steps-timeline">
              <div className="calc-label">O que acontece depois</div>
              {[
                ["Confirmação do pedido", "Validamos consigo os detalhes, a cobertura na sua zona e o preço final."],
                ["Reserva da data", "Escolhe o plano e garante a disponibilidade do profissional parceiro."],
                ["Apresentação do profissional", "Dizemos-lhe quem vai realizar o trabalho."],
                ["Acompanhamento", "A Pintura360 acompanha a execução do início ao fim."],
                ["Pagamento final", "Só depois de confirmar que está satisfeito com o resultado."],
              ].map(([t, d], i) => (
                <div className="timeline-row" key={t}><span className="timeline-num">{i + 1}</span><div><strong>{t}</strong><p>{d}</p></div></div>
              ))}
            </div>

            <p className="trust-footer-line">Orçamento válido por 30 dias · Os seus dados nunca são partilhados com terceiros.</p>
          </div>

          {erroEnvio && <p className="submit-error" role="alert">{erroEnvio}</p>}

          <div className="wiz-nav">
            <button type="button" className="btn btn-outline-navy" onClick={anterior} disabled={aEnviar}>{step === 1 ? "← Voltar ao início" : "Anterior"}</button>
            {step < TOTAL_STEPS ? (
              <button type="button" className="btn btn-orange" onClick={seguinte}>Seguinte</button>
            ) : (
              <button type="submit" className="btn btn-orange" id="wizBtnSubmit" disabled={aEnviar}>
                {aEnviar ? <><span className="btn-spinner" aria-hidden="true" /> {estadoEnvio || "A enviar…"}</> : "Criar Pedido"}
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ===================== CONFIRMAÇÃO / PAGAMENTO ===================== */}
      {registo && (
        <div className={`confirm-phase${fase === "confirm" ? " visible" : ""}`}>
          <div className="confirm-registered">
            <span>✓ Pedido registado</span>
            <strong>Referência {registo.referencia}</strong>
            <button type="button" onClick={() => void downloadQuotePDF(registo)}>↓ Resumo em PDF</button>
          </div>
          <div className="confirm-account">
            <span>👤</span>
            <p><strong>Acompanhe este pedido online.</strong> Crie uma conta de cliente com o mesmo telemóvel e o pedido fica guardado na sua área.</p>
            <a href={`/entrar?tipo=cliente&modo=criar&ref=${encodeURIComponent(registo.referencia)}`} className="btn btn-outline-navy">Criar conta</a>
          </div>
          {fotosFalhadas > 0 && (
            <p className="confirm-photo-warning">
              {fotosFalhadas === 1 ? "Uma fotografia não foi enviada." : `${fotosFalhadas} fotografias não foram enviadas.`} Pode enviá-las depois pelo WhatsApp, indicando a referência.
            </p>
          )}
          {pagamentoCancelado && (
            <p className="confirm-photo-warning">
              Pagamento cancelado — pode tentar novamente quando quiser.
            </p>
          )}
          <div className="confirm-grid">
            <div className="confirm-main">
              <div className="confirm-header">
                <div className="confirm-header-icon">🛡️</div>
                <div>
                  <h3>Confirmação da Reserva</h3>
                  <p className="wiz-sub" style={{ margin: 0 }}>Reveja os detalhes do seu pedido antes de garantir a data.</p>
                </div>
              </div>

              <div className="confirm-box">
                <div className="calc-label">Resumo do pedido</div>
                <div className="confirm-summary-grid">
                  <div className="confirm-summary-item"><span>Serviço</span><strong>{SERVICE_LABELS[registo.tipo]}</strong></div>
                  <div className="confirm-summary-item"><span>Área faturável</span><strong>{registo.areaFaturavel} m²</strong></div>
                  <div className="confirm-summary-item"><span>Plano escolhido</span><strong>{TIER_LABELS_PT[registo.plano]}</strong></div>
                  <div className="confirm-summary-item"><span>Materiais</span><strong>{registo.comMateriais ? "🎨 Pintura360 fornece" : "🏠 Cliente fornece"}</strong></div>
                  <div className="confirm-summary-item"><span>Prazo pretendido</span><strong>{PRAZOS.find((p) => p.value === registo.prazo)?.curto ?? (registo.prazo || "-")}</strong></div>
                  <div className="confirm-summary-item"><span>Localização</span><strong>{registo.localidade || "-"}</strong></div>
                </div>
                <div className="confirm-total-row"><span>Valor total estimado</span><strong>{registo.preco} €</strong></div>
              </div>

              <div className="confirm-protected-box">
                <div className="confirm-protected-icon">🔒</div>
                <div className="confirm-protected-list">
                  <div className="confirm-protected-check">✓ Depósito reembolsável até 48h antes</div>
                  <div className="confirm-protected-check">✓ Profissionais verificados</div>
                  <div className="confirm-protected-check">✓ Pagamento só é entregue ao profissional após conclusão</div>
                  <div className="confirm-protected-check">✓ Acompanhamento Pintura360 do início ao fim</div>
                </div>
              </div>

              <div className="confirm-box">
                <div className="calc-label">Resumo do pagamento</div>
                <div className="confirm-pay-row"><span>Valor total do projeto</span><strong>{registo.preco} €</strong></div>
                <div className="confirm-pay-row"><span>A pagar agora (depósito)</span><strong>{deposito.agora} €</strong></div>
                <div className="confirm-pay-row"><span>Restante após conclusão</span><strong>{deposito.depois} €</strong></div>
                <div className="confirm-pay-split">
                  <div className="confirm-pay-split-item"><strong>50% agora</strong><span>Depósito reembolsável</span></div>
                  <div className="confirm-pay-split-item"><strong>50% no fim</strong><span>Pagamento final</span></div>
                </div>
              </div>

              <button
                type="button" className="confirm-nif-toggle"
                onClick={() => { setNifAberto((v) => !v); setTimeout(() => nifInput.current?.focus(), 0); }}
              >{nifAberto ? "− Ocultar NIF" : "+ Incluir NIF na fatura"}</button>
              {nifAberto && (
                <div className="confirm-nif-field">
                  <input ref={nifInput} type="text" inputMode="numeric" placeholder="Número de Contribuinte" maxLength={9} value={nif} onChange={(e) => setNif(e.target.value.replace(/\D/g, ""))} />
                </div>
              )}

              <div className="calc-label" style={{ margin: "22px 0 12px" }}>Como prefere pagar?</div>
              <div className="confirm-method-list">
                {([
                  ["mbway", <img key="i" src="/site/mbway.svg" alt="" className="mbway-icon" />, "MB WAY"],
                  ["multibanco", <img key="i" src="/site/multibanco.svg" alt="" className="mb-icon" />, "Multibanco"],
                  ["cartao", "💳", "Cartão"],
                  ["klarna", <Image key="i" src="/site/klarna.png" alt="" className="klarna-row-logo" width={3222} height={1566} />, "Klarna"],
                  ["transferencia", "🏦", "Transferência bancária"],
                ] as const).map(([v, icon, label]) => (
                  <label className="confirm-method-row" key={v}>
                    <input type="radio" name="metodoPagamento" value={v} checked={metodo === v} onChange={() => setMetodo(v)} />
                    <span className="confirm-method-icon">{icon}</span>
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              {metodo === "transferencia" ? (
                <p className="confirm-method-note">
                  Após reservar, mostramos aqui o IBAN da Pintura360 para fazer a transferência. Confirmamos o pagamento manualmente assim que o recebermos.
                </p>
              ) : (
                <p className="confirm-method-note">A escolha final do método é feita na página segura de pagamento.</p>
              )}

              {metodo === "transferencia" && (
                <div className="confirm-box" style={{ marginTop: 12 }}>
                  <div className="calc-label">Dados para transferência</div>
                  {PINTURA360_IBAN ? (
                    <>
                      <div className="confirm-pay-row"><span>Titular</span><strong>Pintura360</strong></div>
                      <div className="confirm-pay-row"><span>IBAN</span><strong>{PINTURA360_IBAN}</strong></div>
                      <div className="confirm-pay-row"><span>Referência a indicar</span><strong>{registo.referencia}</strong></div>
                    </>
                  ) : (
                    <p className="wiz-sub" style={{ margin: 0 }}>Enviamos-lhe o IBAN e as instruções por WhatsApp/email a seguir à reserva.</p>
                  )}
                </div>
              )}

              {erroPagamento && <p className="confirm-pay-fallback">{erroPagamento}</p>}

              <button type="button" className="btn btn-orange confirm-pay-btn" onClick={aoPagar} disabled={aProcessarPagamento}>
                {aProcessarPagamento
                  ? "A processar…"
                  : metodo === "transferencia"
                    ? <>🔒 Reservar Data — <span>{deposito.agora} €</span></>
                    : <>🔒 Pagar e Reservar — <span>{deposito.agora} €</span></>}
              </button>
              <p className="confirm-pay-note">Pagamento seguro · Pode cancelar até 48h antes</p>
              <div className="confirm-methods-row">
                <span className="confirm-method-chip">💳 Cartão</span>
                <span className="confirm-method-chip">MB WAY</span>
                <span className="confirm-method-chip confirm-method-chip-svg"><img src="/site/multibanco.svg" alt="Multibanco" className="mb-icon" /></span>
                <span className="confirm-method-chip confirm-method-chip-img"><Image src="/site/klarna.png" alt="Klarna" className="klarna-chip-logo" width={3222} height={1566} /></span>
                <span className="confirm-method-chip">🔒 SSL Seguro</span>
              </div>
            </div>

            <div className="confirm-side">
              <div className="confirm-side-box">
                <strong>Tem dúvidas antes de reservar?</strong>
                <p>Estamos disponíveis para esclarecer qualquer questão sobre o seu pedido.</p>
                <a href={waLink(mensagemWhatsApp(registo))} target="_blank" rel="noopener noreferrer" className="btn btn-orange" style={{ width: "100%" }}>WhatsApp</a>
                <p className="confirm-side-hours">Horário: seg-sáb · 9h-19h</p>
              </div>
              <div className="confirm-side-trust">
                <div className="confirm-side-trust-item">👤 <span>Profissionais verificados</span></div>
                <div className="confirm-side-trust-item">🔄 <span>Substituição em caso de imprevisto</span></div>
                <div className="confirm-side-trust-item">🎧 <span>Acompanhamento até ao fim</span></div>
                <div className="confirm-side-trust-item">🛡️ <span>Pagamento protegido</span></div>
              </div>
              <div className="confirm-side-safe">🔒 A sua reserva é processada com segurança, do início ao fim.</div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== SUCESSO (regresso do pagamento) ===================== */}
      {registo && (
        <div className={`calc-success${fase === "success" ? " visible" : ""}`}>
          <div className="icon"><svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7" /></svg></div>
          <h3>🎉 Pedido recebido!</h3>
          <p className="lead-ref">Referência do pedido<br /><strong>{registo.referencia}</strong></p>
          <div className="next-steps">
            <div className="calc-label">O que acontece agora?</div>
            <div className="next-step-row">1️⃣ Analisamos o seu projeto</div>
            <div className="next-step-row">2️⃣ Validamos as informações e fotografias</div>
            <div className="next-step-row">3️⃣ Entramos em contacto consigo</div>
          </div>
          <div className="success-actions">
            <button type="button" className="btn btn-orange" onClick={() => void downloadQuotePDF(registo)}>Descarregar Resumo em PDF</button>
            <a href={waLink(mensagemWhatsApp(registo))} target="_blank" rel="noopener noreferrer" className="btn btn-outline-navy">Confirmar no WhatsApp</a>
          </div>
        </div>
      )}
    </>
  );
}
