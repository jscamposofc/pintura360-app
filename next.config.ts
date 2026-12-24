import type { NextConfig } from "next";

// Cabeçalhos de segurança estáticos (iguais em todos os pedidos). A
// Content-Security-Policy fica em src/proxy.ts, porque precisa de um nonce
// diferente a cada pedido (para os scripts do Google Tag Manager) — ver ali
// os comentários sobre quais domínios estão autorizados e porquê.
const nextConfig: NextConfig = {
  poweredByHeader: false, // esconde "X-Powered-By: Next.js"
  // URLs do site antigo (ficheiros .html, antes da migração para Next.js)
  // que o Google ainda tem indexadas e que hoje dão 404 — encontrado na
  // auditoria do Search Console de 24/12/2026. Redireciona para o
  // equivalente atual em vez de deixar o erro persistir no índice.
  async redirects() {
    return [
      { source: "/pedido-orcamento.html", destination: "/#orcamento", permanent: true },
      { source: "/trabalhe-connosco.html", destination: "/trabalhe-connosco", permanent: true },
      { source: "/privacidade.html", destination: "/privacidade", permanent: true },
      { source: "/cookies.html", destination: "/cookies", permanent: true },
      { source: "/termos.html", destination: "/termos", permanent: true },
      // Página de listagem pública de profissionais do site antigo — não
      // existe equivalente direto no site atual, por isso vai para a home.
      { source: "/profissionais.html", destination: "/", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // HSTS completo — força HTTPS em todos os subdomínios durante 2 anos.
          // Não submetemos o domínio à lista de preload do browser (hstspreload.org);
          // isso é uma ação externa separada, não necessária para o cabeçalho funcionar.
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Redundante com "frame-ancestors" da CSP, mas mantém-se para
          // browsers mais antigos que não suportam frame-ancestors.
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // O site não usa câmara, microfone nem geolocalização em lado
          // nenhum (confirmado: sem getUserMedia/navigator.geolocation no
          // código) — por isso vão desligados.
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
