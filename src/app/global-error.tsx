"use client";

// Última rede de segurança: só é usado se o próprio layout raiz (src/app/layout.tsx)
// falhar. É muito pouco provável de acontecer (o layout raiz hoje é simples, sem
// buscas de dados), mas o Next.js exige este ficheiro para não mostrar um erro em
// branco nesse caso extremo. Tem de definir o próprio <html>/<body> e, por segurança,
// não depende de nenhum outro componente ou ficheiro CSS do site (que também poderiam
// ter falhado), por isso usa apenas estilo embutido.
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="pt-PT">
      <body
        style={{
          margin: 0,
          fontFamily: "Arial, Helvetica, sans-serif",
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
          background: "#0f1b33",
          color: "#fff",
          padding: 24,
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: 480 }}>
          <h1 style={{ fontSize: "1.6rem", marginBottom: 12 }}>Algo correu mal</h1>
          <p style={{ opacity: 0.85, marginBottom: 24 }}>
            Pedimos desculpa pelo incómodo. Tente novamente dentro de momentos.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              background: "#ff6a1a",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "12px 24px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Tentar Novamente
          </button>
        </div>
      </body>
    </html>
  );
}
