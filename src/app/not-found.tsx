import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

// Página 404 — aparece quando o endereço não corresponde a nenhuma página do site.
// Nota: fica fora do layout de (site) porque o Next.js só usa o layout raiz
// para endereços totalmente desconhecidos, por isso o Header e o Footer são
// colocados aqui diretamente (são os mesmos componentes usados no resto do site).
export const metadata = { title: "Página não encontrada — Pintura360" };

export default function NotFound() {
  return (
    <>
      <Header />
      <main>
        <section className="section">
          <div className="container center" style={{ maxWidth: 560 }}>
            <span className="eyebrow">Erro 404</span>
            <h1 style={{ fontSize: "2.1rem" }}>Página não encontrada</h1>
            <p className="muted">
              A página que procura não existe ou foi movida. Verifique o endereço ou
              volte à página inicial.
            </p>
            <div style={{ marginTop: 24 }}>
              <Link href="/" className="btn btn-orange">Voltar à Página Inicial</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
