import type { MetadataRoute } from "next";

// URL base do site. Usa a variável de ambiente já existente (NEXT_PUBLIC_SITE_URL);
// se não estiver definida no momento do build, usa o domínio de produção como recurso.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://pintura360.pt";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/cliente", "/entrar", "/parceiro"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
