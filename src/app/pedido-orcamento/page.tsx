import WizardOrcamento from "@/components/WizardOrcamento";
import VideoExplicativo from "@/components/VideoExplicativo";

export const metadata = { title: "Pedir Orçamento — Pintura360" };

export default async function PedidoOrcamento({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; servico?: string; area?: string; plano?: string; material?: string }>;
}) {
  const sp = await searchParams;
  return (
    <section className="section-sm">
      <div className="container">
        <div className="center" style={{ marginBottom: 28 }}>
          <span className="eyebrow">Pedido de Orçamento</span>
          <h1 style={{ fontSize: "1.9rem" }}>Vamos encontrar o profissional certo para si</h1>
        </div>
        {sp.erro && (
          <div className="alert alert-error" style={{ maxWidth: 760, margin: "0 auto 16px" }}>
            Não foi possível submeter o pedido. Verifique os dados e tente novamente.
          </div>
        )}
        <WizardOrcamento inicial={{ servico: sp.servico, area: sp.area, plano: sp.plano, material: sp.material }} />
        <div className="center" style={{ maxWidth: 640, margin: "56px auto 24px" }}>
          <span className="eyebrow">Preços transparentes</span>
          <h2 style={{ fontSize: "1.6rem" }}>Como calculamos a sua estimativa</h2>
          <p className="muted">Metros quadrados, planos, material incluído e preço fixo para trabalhos pequenos — explicado em 2 minutos.</p>
        </div>
        <VideoExplicativo
          id="video-calculadora"
          nome="pintura360-video2"
          titulo="A calculadora e os metros quadrados"
          duracao="2:03"
        />
      </div>
    </section>
  );
}
