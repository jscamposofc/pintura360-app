import type { Metadata } from "next";
import { headers } from "next/headers";
import { GoogleTagManager } from "@next/third-parties/google";
import "./globals.css";
import "./site.css";
import "./extras.css";

const TITULO = "Pintura360 — Pintura Profissional na Grande Lisboa";
const DESCRICAO =
  "Pintamos. Cuidamos. Cumprimos. Serviço completo de pintura na Grande Lisboa, do orçamento à limpeza final. Peça já o seu orçamento grátis.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://pintura360.pt"),
  title: TITULO,
  description: DESCRICAO,
  openGraph: {
    title: TITULO,
    description: DESCRICAO,
    type: "website",
    images: [
      {
        url: "/site/hero-bg.jpg",
        width: 1100,
        height: 793,
        alt: "Divisão em processo de pintura pela Pintura360",
      },
    ],
  },
  verification: {
    google: "pjzbsm-DXJPn_1aOi4mmLat3lWfj_MYA0mMVi_Zrd04",
  },
  twitter: {
    card: "summary_large_image",
    title: TITULO,
    description: DESCRICAO,
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Nonce gerado por pedido no middleware (src/middleware.ts) — autoriza só
  // este script de arranque do GTM na Content-Security-Policy, em vez de
  // abrir script-src com 'unsafe-inline'.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="pt-PT">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@600;700;800&family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
        <GoogleTagManager gtmId="GTM-M6BD5VNB" nonce={nonce} />
      </body>
    </html>
  );
}
