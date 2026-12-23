import type { Metadata } from "next";
import Image from "next/image";
import Orcamento from "@/components/Orcamento";
import VideoExplicativo from "@/components/VideoExplicativo";
import { WHATSAPP_NUMBER } from "@/lib/opcoes";

// Página inicial — layout do site original (pintura360.pt).

export const metadata: Metadata = {
  title: "Pintura360 — Pintura Profissional na Grande Lisboa",
  description:
    "A Pintura360 liga-o a profissionais de pintura verificados na Grande Lisboa, incluindo margem sul e Setúbal. Estimativa imediata, preço transparente e pagamento protegido — peça já a sua estimativa grátis.",
  alternates: { canonical: "/" },
};

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://pintura360.pt";

// Concelhos cobertos (Área Metropolitana de Lisboa) — decisão fechada do
// dono, 22/dez/2026. Usado no schema, na FAQ e na faixa "Onde trabalhamos".
const CONCELHOS_COBERTURA = [
  "Alcochete", "Almada", "Amadora", "Barreiro", "Cascais", "Lisboa", "Loures",
  "Mafra", "Moita", "Montijo", "Odivelas", "Oeiras", "Palmela", "Seixal",
  "Sesimbra", "Setúbal", "Sintra", "Vila Franca de Xira",
];

// Dados estruturados (schema.org). @type "Organization" (não "HousePainter"):
// a Pintura360 é a plataforma, não a empresa que executa a pintura — ver
// decisão fechada do dono, 22/dez/2026.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Pintura360",
  description:
    "Plataforma que liga clientes a profissionais de pintura parceiros verificados na Grande Lisboa, incluindo margem sul e Setúbal — estimativa de preço, seleção de profissional, coordenação do projeto e pagamento protegido.",
  areaServed: CONCELHOS_COBERTURA,
  url: SITE_URL,
  telephone: `+${WHATSAPP_NUMBER}`,
  email: "geral@pintura360.pt",
  priceRange: "€150–€3000",
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    opens: "09:00",
    closes: "18:00",
  },
  // Sem morada de propósito: o registo da conta é individual, e a morada
  // pode ser residencial — só adicionar se o CEO confirmar que quer
  // tornar essa morada pública e que é mesmo um local de atendimento.
  // Sem aggregateRating/review de propósito: ainda não temos avaliações
  // reais de clientes. Só se adiciona quando houver reviews verdadeiras —
  // schema de avaliações falsas é penalizado pelo Google.
};

// Perguntas frequentes — respostas alinhadas com o modelo de plataforma
// (briefing de correções de 22/dez/2026). Sem prazos ou números inventados.
const FAQ = [
  {
    q: "O que é a Pintura360?",
    a: "A Pintura360 é uma plataforma que liga clientes a profissionais de pintura parceiros verificados na Grande Lisboa. Tratamos da estimativa, da seleção do profissional, da coordenação e do acompanhamento do projeto; a execução é feita pelo profissional parceiro atribuído ao seu pedido.",
  },
  {
    q: "Quanto custa pintar com a Pintura360?",
    a: "Depende da área e do tipo de serviço (interior, exterior ou comercial). Use a calculadora: indica a área, as divisões e se quer que a tinta seja fornecida, e recebe logo três estimativas (Essencial, Recomendado e Premium), com IVA incluído. São valores indicativos: o preço final é confirmado consigo, após validação do pedido, antes de qualquer reserva ou pagamento.",
  },
  {
    q: "O preço da calculadora é o preço final?",
    a: "Não. É uma estimativa fundamentada na informação que nos dá. Depois de validarmos o estado das superfícies e os detalhes do trabalho — por fotografias ou visita técnica — confirmamos o preço final consigo. Só avança para reserva se concordar com esse valor.",
  },
  {
    q: "Preciso de fornecer a tinta ou o profissional traz?",
    a: "As duas opções estão disponíveis. Pode escolher tinta fornecida no âmbito do serviço (incluída na estimativa) ou fornecer a sua própria tinta — a escolha é feita logo no início do pedido.",
  },
  {
    q: "Como funciona o pagamento?",
    a: "Em duas partes: 50% na reserva da data, depois de confirmarmos disponibilidade e preço final (sinal reembolsável até 48h antes do início), e os restantes 50% só depois de o trabalho estar concluído e de confirmar que está satisfeito.",
  },
  {
    q: "Quem emite a fatura?",
    a: "A fatura do serviço de pintura é emitida pelo profissional parceiro que executa o trabalho. A Pintura360 acompanha o projeto e processa os pagamentos de forma protegida, mas não é a entidade faturante do serviço.",
  },
  {
    q: "Quem dá garantia do trabalho?",
    a: "A garantia da execução é prestada pelo profissional parceiro que realiza o trabalho, pelo prazo de 2 anos a contar da conclusão do serviço, nos termos indicados na proposta confirmada consigo antes da reserva. Se surgir algum problema, fale connosco: a Pintura360 acompanha a situação junto do profissional até ficar resolvida.",
  },
  {
    q: "Os profissionais são verificados?",
    a: "Sim. Os profissionais parceiros candidatam-se e passam por um processo de aprovação da Pintura360 antes de poderem receber pedidos de clientes.",
  },
  {
    q: "Posso cancelar depois de reservar a data?",
    a: "Sim — o sinal é reembolsável até 48h antes da data marcada para o início do trabalho.",
  },
  {
    q: "A Pintura360 cobre toda a Grande Lisboa?",
    a: `Sim, trabalhamos em toda a Grande Lisboa, incluindo a margem sul e Setúbal, com profissionais parceiros verificados: ${CONCELHOS_COBERTURA.join(", ")}. Indique a sua localidade no pedido e confirmamos a disponibilidade do profissional para a sua zona e datas no primeiro contacto, antes de qualquer compromisso.`,
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

const Check = () => (
  <span className="check"><svg viewBox="0 0 16 16"><path d="M2 8l4 4 8-8" /></svg></span>
);

const METODO = [
  { t: "Preparação", d: "Preparação das superfícies para um resultado perfeito.", p: "M14 4l6 6-9 9H5v-6l9-9z" },
  { t: "Proteção", d: "Protegemos o que mais importa: os seus móveis, chãos e detalhes.", p: "M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z" },
  { t: "Reparação", d: "Correção de imperfeições para acabamentos impecáveis.", p: "M3 21l4-1 11-11-3-3L4 17l-1 4z" },
  { t: "Pintura", d: "Pintura profissional com materiais de alta qualidade.", p: "M14 4l6 6-9 9H5v-6l9-9z" },
  { t: "Acabamento", d: "Detalhes que fazem toda a diferença no resultado final.", p: "M12 17.3l-6.2 3.6 1.6-7L2 9.2l7.1-.6L12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7z" },
  { t: "Limpeza", d: "O profissional deixa tudo limpo e pronto a desfrutar.", p: "M3 20h18M6 20V10l6-6 6 6v10" },
];

export default function Home() {
  return (
    <>
      {/* Dados estruturados para motores de busca (schema.org) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* HERO */}
      <section className="hero" id="inicio" style={{ padding: 0 }}>
        <div className="hero-grid">
          <div className="hero-text">
            <p className="hero-eyebrow">Pintura Profissional na Grande Lisboa</p>
            <h1>Pintamos.<br />Cuidamos.<br /><span className="accent">Cumprimos.</span></h1>
            <p className="hero-sub">A Pintura360 liga-o a profissionais de pintura verificados na Grande Lisboa e acompanha o seu projeto do primeiro contacto à limpeza final — com estimativa imediata, preço transparente e pagamento protegido.</p>
            <div className="hero-trust">
              <div className="hero-trust-item">
                <div className="icon"><svg viewBox="0 0 24 24"><path d="M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6l7-3z" /><path d="M9 12l2 2 4-4" /></svg></div>
                <span>Profissionais verificados</span>
              </div>
              <div className="hero-trust-item">
                <div className="icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></svg></div>
                <span>Acompanhamento do início ao fim</span>
              </div>
              <div className="hero-trust-item">
                <div className="icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="5" /><path d="M12 13v0" /><path d="M8.5 12L6 21l6-3 6 3-2.5-9" /></svg></div>
                <span>Estimativa clara, sem surpresas</span>
              </div>
            </div>
          </div>
          <div className="hero-visual">
            <Image
              className="hero-visual-bg"
              src="/site/hero-bg.jpg"
              alt="Divisão em processo de pintura"
              fill
              sizes="(max-width: 980px) 100vw, 50vw"
              priority
            />
            <Image
              className="hero-badge-img"
              src="/site/hero-badge.jpg"
              alt="360° — Cuidado em cada detalhe, do primeiro contacto à limpeza final."
              width={1449}
              height={545}
            />
          </div>
        </div>
      </section>

      {/* CONFIANÇA + CTA RÁPIDA */}
      <section className="trust-cta-band">
        <div className="wrap trust-cta-inner reveal">
          <div className="trust-cta-list">
            <div className="trust-cta-item">
              <div className="trust-cta-icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></svg></div>
              <div><strong>Estimativa em minutos</strong><p>Indique a área e o tipo de serviço e veja logo uma estimativa de preço, sem esperar por ninguém. O valor final é confirmado consigo antes da reserva.</p></div>
            </div>
            <div className="trust-cta-item">
              <div className="trust-cta-icon"><svg viewBox="0 0 24 24"><path d="M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6l7-3z" /></svg></div>
              <div><strong>Sinal protegido com a Stripe</strong><p>Pagamentos processados com a mesma tecnologia usada por milhares de empresas em todo o mundo.</p></div>
            </div>
            <div className="trust-cta-item">
              <div className="trust-cta-icon"><svg viewBox="0 0 24 24"><path d="M4 12h16M4 6h16M4 18h10" /></svg></div>
              <div><strong>Consigo do início ao fim</strong><p>A Pintura360 seleciona o profissional parceiro, coordena o projeto em cada etapa e está disponível até à limpeza final.</p></div>
            </div>
          </div>
          <a href="#orcamento" className="btn btn-orange trust-cta-btn">Pedir o Meu Orçamento →</a>
        </div>
      </section>

      {/* MÉTODO */}
      <section id="como-trabalhamos">
        <div className="wrap">
          <div className="section-head reveal">
            <p className="section-eyebrow">O Nosso Método</p>
            <h2>Um serviço completo, sem preocupações.</h2>
          </div>
          <div className="metodo-steps reveal">
            {METODO.map((m, i) => (
              <div className="metodo-step" key={m.t}>
                <div className="metodo-icon"><svg viewBox="0 0 24 24"><path d={m.p} /></svg></div>
                <div className="metodo-num">{String(i + 1).padStart(2, "0")}</div>
                <div className="metodo-title">{m.t}</div>
                <div className="metodo-desc">{m.d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* VÍDEO EXPLICATIVO */}
      <section id="como-funciona">
        <div className="wrap">
          <div className="section-head reveal">
            <p className="section-eyebrow">Como Funciona</p>
            <h2>Veja como funciona a contratação.</h2>
          </div>
          <div className="reveal">
            <VideoExplicativo
              nome="pintura360-video1"
              titulo="Veja como funciona a contratação"
              duracao="1:16"
            />
          </div>
        </div>
      </section>

      {/* CALCULADORA */}
      <section className="calc-section" id="orcamento">
        <div className="wrap">
          <div className="section-head reveal">
            <p className="section-eyebrow">Orçamento Personalizado</p>
            <h2>Monte o seu projeto e veja a estimativa.</h2>
            <p>Adicione as divisões, paredes ou tetos que quer pintar — calculamos tudo automaticamente.</p>
          </div>
          <div className="calc-card reveal" id="wizardCard">
            <Orcamento />
          </div>
          <div className="reveal" style={{ marginTop: 40 }}>
            <VideoExplicativo
              id="video-calculadora"
              nome="pintura360-video2"
              titulo="A calculadora e os metros quadrados"
              duracao="2:03"
            />
          </div>
        </div>
      </section>

      {/* PORQUÊ ESCOLHER */}
      <section className="why-section" id="sobre">
        <div className="wrap">
          <div className="why-grid reveal">
            <div className="why-list">
              <p className="section-eyebrow">Porque Escolher a Pintura360?</p>
              <h2>Mais que pintura, tranquilidade para si.</h2>
              <ul className="why-checklist">
                <li><Check /> Cumprimos o prazo combinado</li>
                <li><Check /> Orçamento claro e sem surpresas</li>
                <li><Check /> Profissionais qualificados</li>
                <li><Check /> Atendimento próximo e transparente</li>
                <li><Check /> Respeito total pelo seu espaço</li>
              </ul>
            </div>
            <div className="why-photo">
              <Image
                src="/site/why-photo.jpg"
                alt="Profissional Pintura360 a pintar uma parede"
                fill
                sizes="(max-width: 980px) 100vw, 33vw"
              />
            </div>
            <div className="why-quote">
              <div className="quote-mark">&ldquo;</div>
              <p>Este espaço está reservado para uma avaliação real de um cliente Pintura360 — ainda não temos nenhuma publicada.</p>
            </div>
          </div>
        </div>
      </section>

      {/* PROJETOS */}
      <section id="projetos">
        <div className="wrap">
          <div className="projetos-head reveal">
            <div className="section-head" style={{ marginBottom: 0 }}>
              <p className="section-eyebrow">Projetos Recentes</p>
              <h2>Transformamos espaços.<br />Criamos novos ambientes.</h2>
            </div>
          </div>
          <div className="projects-placeholder reveal">
            <div className="icon"><svg viewBox="0 0 40 40"><rect x="5" y="8" width="30" height="24" rx="1" /><circle cx="14" cy="16" r="3" /><path d="M5 27l9-9 8 8 4-4 9 9" /></svg></div>
            <h3>Portfólio em preparação</h3>
            <p>Não apresentamos imagens de stock como se fossem projetos Pintura360. Assim que os primeiros projetos estiverem documentados, serão apresentados aqui.</p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq">
        <div className="wrap">
          <div className="section-head reveal">
            <p className="section-eyebrow">Dúvidas Frequentes</p>
            <h2>Perguntas que nos fazem muito.</h2>
          </div>
          <div className="faq-list reveal">
            {FAQ.map((f) => (
              <details key={f.q} className="faq-item">
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ONDE TRABALHAMOS */}
      <section id="onde-trabalhamos" className="coverage-band">
        <div className="wrap reveal">
          <p className="coverage-label">Onde trabalhamos</p>
          <p className="coverage-list">{CONCELHOS_COBERTURA.join(" · ")}</p>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="cta-final">
        <div className="wrap">
          <div className="cta-final-inner reveal">
            <div style={{ borderLeft: "3px solid var(--orange)", paddingLeft: 22 }}>
              <h2>Pronto para transformar o seu espaço?</h2>
              <p>Peça uma estimativa gratuita e sem compromisso. Confirmamos o preço final consigo antes da reserva.</p>
            </div>
            <div className="cta-final-info">
              <div className="cta-final-item">
                <div className="icon"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M3 10h18M8 2v4M16 2v4" /></svg></div>
                <span>Resposta rápida, em até 24h</span>
              </div>
              <div className="cta-final-item">
                <div className="icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="5" /><path d="M12 13v0" /><path d="M8.5 12L6 21l6-3 6 3-2.5-9" /></svg></div>
                <span>Estimativa gratuita, sem compromisso</span>
              </div>
            </div>
            <div className="cta-final-actions">
              <a href="#orcamento" className="btn btn-orange">Pedir estimativa</a>
              <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline-white">Falar no WhatsApp</a>
            </div>
            <p className="cta-final-contact">
              Telefone: <a href={`tel:+${WHATSAPP_NUMBER}`}>+{WHATSAPP_NUMBER.slice(0, 3)} {WHATSAPP_NUMBER.slice(3, 6)} {WHATSAPP_NUMBER.slice(6, 9)} {WHATSAPP_NUMBER.slice(9)}</a>
              {" · "}Email: <a href="mailto:geral@pintura360.pt">geral@pintura360.pt</a>
              {" · "}Horário de atendimento: segunda a sexta, das 09h às 18h
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
