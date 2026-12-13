"use client";

import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

// Página de erro genérica — aparece quando algo falha de forma inesperada
// numa página do site. Tem de ser "use client" porque o Next.js só aceita
// error.tsx como Client Component.
export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <>
      <Header />
      <main>
        <section className="section">
          <div className="container center" style={{ maxWidth: 560 }}>
            <span className="eyebrow">Ocorreu um erro</span>
            <h1 style={{ fontSize: "2.1rem" }}>Algo correu mal</h1>
            <p className="muted">
              Pedimos desculpa pelo incómodo. Pode tentar novamente ou voltar à página
              inicial. Se o problema continuar, contacte-nos.
            </p>
            <div style={{ marginTop: 24, display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <button type="button" onClick={() => reset()} className="btn btn-orange">
                Tentar Novamente
              </button>
              <Link href="/" className="btn btn-outline-navy">Voltar à Página Inicial</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
