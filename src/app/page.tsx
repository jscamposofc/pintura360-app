import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";
import ProcessAnimation from "@/components/ProcessAnimation";
import VideoExplicativo from "@/components/VideoExplicativo";
import CalculadoraRapida from "@/components/CalculadoraRapida";

const METODO: [string, string][] = [
  ["Preparação", "Preparação das superfícies para um resultado perfeito."],
  ["Proteção", "Protegemos o que mais importa: os seus móveis, chãos e detalhes."],
  ["Reparação", "Correção de imperfeições para acabamentos impecáveis."],
  ["Pintura", "Pintura profissional com materiais de alta qualidade."],
  ["Acabamento", "Detalhes que fazem toda a diferença no resultado final."],
  ["Limpeza", "Deixamos tudo limpo e pronto para desfrutar."],
];

const PORQUE = [
  "Cumprimos o prazo combinado",
  "Orçamento claro e sem surpresas",
  "Profissionais qualificados",
  "Atendimento próximo e transparente",
  "Respeito total pelo seu espaço",
];

export default async function Home() {
  const supabase = createPublicClient();
  const { count } = await supabase
    .from("profissionais_publicos")
    .select("*", { count: "exact", head: true });

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">Plataforma de Pintura · Grande Lisboa</span>
            <h1>Peça o seu orçamento. Nós indicamos o profissional certo.</h1>
            <p className="muted" style={{ fontSize: "1.08rem", maxWidth: 540 }}>
              Descreva o seu projeto e a nossa equipa atribui-o a um profissional verificado
              na sua zona. Só paga depois do trabalho ser atribuído e confirmado. Simples,
              transparente, seguro.
            </p>
            <div className="hero-actions">
              <Link href="/pedido-orcamento" className="btn btn-orange">Pedir Orçamento Grátis</Link>
              <Link href="/trabalhe-connosco" className="btn btn-outline-navy">Quero Receber Trabalhos</Link>
            </div>
            <div className="hero-stats">
              <div className="hero-stat"><b>{(count ?? 0) + "+"}</b><span>Profissionais verificados</span></div>
              <div className="hero-stat"><b>48h</b><span>Tempo médio de resposta</span></div>
              <div className="hero-stat"><b>100%</b><span>Pagamento protegido</span></div>
            </div>
          </div>
          <div className="hero-photo">
            <img src="/fotos/hero-divisao-pintura.jpg" alt="Profissional Pintura360 a pintar uma divisão" />
            <div className="hero-photo-badge">360° de cuidado — do primeiro contacto à limpeza final.</div>
          </div>
        </div>
      </section>

      <section className="trust-band">
        <div className="container trust-grid">
          <div className="trust-item">
            <span className="trust-ic" aria-hidden="true">⚡</span>
            <div><strong>Orçamento pronto em minutos</strong><p>Indique os dados do seu espaço e veja logo uma estimativa, sem esperar por ninguém.</p></div>
          </div>
          <div className="trust-item">
            <span className="trust-ic" aria-hidden="true">🛡️</span>
            <div><strong>Profissionais verificados</strong><p>NIF, atividade e experiência confirmados antes de entrarem na rede Pintura360.</p></div>
          </div>
          <div className="trust-item">
            <span className="trust-ic" aria-hidden="true">🤝</span>
            <div><strong>Consigo do início ao fim</strong><p>A nossa equipa acompanha o projeto em cada etapa, até à limpeza final.</p></div>
          </div>
          <Link href="/#orcamento" className="btn btn-orange trust-cta">Pedir o Meu Orçamento →</Link>
        </div>
      </section>

      <section className="section" id="como-funciona">
        <div className="container">
          <div className="center" style={{ maxWidth: 640, margin: "0 auto 36px" }}>
            <span className="eyebrow">Como funciona</span>
            <h2>Do pedido à parede pintada, em 4 passos.</h2>
          </div>
          <ProcessAnimation />
          <div style={{ marginTop: 40 }}>
            <VideoExplicativo
              nome="pintura360-video1"
              titulo="Veja como funciona a contratação"
              duracao="1:16"
            />
          </div>
          <div className="center" style={{ marginTop: 28 }}>
            <Link href="/como-funciona" className="btn btn-outline-navy">Ver como funciona em detalhe</Link>
          </div>
        </div>
      </section>

      <section className="section" id="metodo" style={{ background: "#fff", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)" }}>
        <div className="container">
          <div className="center" style={{ maxWidth: 640, margin: "0 auto 36px" }}>
            <span className="eyebrow">O Nosso Método</span>
            <h2>Um serviço completo, sem preocupações.</h2>
          </div>
          <div className="metodo-grid">
            {METODO.map(([t, d], i) => (
              <div className="metodo-card" key={t}>
                <span className="metodo-num">{String(i + 1).padStart(2, "0")}</span>
                <h3>{t}</h3>
                <p className="muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="orcamento" style={{ scrollMarginTop: 80 }}>
        <div className="container">
          <div style={{ maxWidth: 640, marginBottom: 36 }}>
            <span className="eyebrow">Orçamento Personalizado</span>
            <h2>Monte o seu projeto e veja a estimativa.</h2>
            <p className="muted">Escolha o tipo de serviço e a área a pintar — calculamos tudo automaticamente.</p>
          </div>
          <CalculadoraRapida />
          <div style={{ marginTop: 48 }}>
            <VideoExplicativo
              id="video-calculadora"
              nome="pintura360-video2"
              titulo="Como funciona a calculadora e os metros quadrados"
              duracao="2:03"
              descricao="O que conta como área a pintar, os 3 planos, o material incluído e o preço fixo para trabalhos pequenos."
            />
          </div>
        </div>
      </section>

      <section className="section" id="porque" style={{ background: "#fff", borderTop: "1px solid var(--line)" }}>
        <div className="container why-grid">
          <div>
            <span className="eyebrow">Porque Escolher a Pintura360?</span>
            <h2>Mais que pintura, tranquilidade para si.</h2>
            <ul className="why-list">
              {PORQUE.map((r) => (
                <li key={r}><span aria-hidden="true">✓</span>{r}</li>
              ))}
            </ul>
            <blockquote className="why-quote">
              Este espaço está reservado para uma avaliação real de um cliente Pintura360 — ainda não temos nenhuma publicada.
            </blockquote>
          </div>
          <div className="why-photo">
            <img src="/fotos/foto-equipa-1.jpg" alt="Profissional Pintura360 a pintar uma parede" />
          </div>
        </div>
      </section>

      <section className="section" id="projetos" style={{ scrollMarginTop: 80 }}>
        <div className="container">
          <div className="center" style={{ maxWidth: 640, margin: "0 auto 36px" }}>
            <span className="eyebrow">Projetos Recentes</span>
            <h2>Transformamos espaços. Criamos novos ambientes.</h2>
          </div>
          <div className="photo-gallery-2">
            <img src="/fotos/hero-divisao-pintura.jpg" alt="Profissional Pintura360 a pintar uma parede cinzenta" />
            <img src="/fotos/foto-equipa-1.jpg" alt="Profissional Pintura360 a pintar, visto de costas" />
          </div>
          <div className="portfolio-note">
            <strong>Portfólio em preparação</strong>
            <p className="muted">Não apresentamos imagens de stock como se fossem projetos Pintura360. Assim que os primeiros projetos estiverem documentados, serão apresentados aqui.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container cta-band">
          <h2>Pronto para transformar o seu espaço?</h2>
          <p className="muted">Fale connosco e receba um orçamento gratuito e sem compromisso.</p>
          <div className="cta-points">
            <span>✓ Resposta rápida</span>
            <span>✓ Orçamento grátis pelo WhatsApp</span>
          </div>
          <div className="hero-actions" style={{ justifyContent: "center" }}>
            <Link href="/pedido-orcamento" className="btn btn-orange">Pedir Orçamento</Link>
            <a href="https://wa.me/351928358968" target="_blank" rel="noopener noreferrer" className="btn btn-outline-navy" style={{ borderColor: "#fff", color: "#fff" }}>
              Falar no WhatsApp
            </a>
          </div>
          <p className="cta-pro">
            É profissional de pintura? <Link href="/trabalhe-connosco">Junte-se à nossa rede →</Link>
          </p>
        </div>
      </section>
    </>
  );
}
