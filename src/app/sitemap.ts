import type { MetadataRoute } from "next";

// URL base do site. Usa a variável de ambiente já existente (NEXT_PUBLIC_SITE_URL);
// se não estiver definida no momento do build, usa o domínio de produção como recurso.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://pintura360.pt";

// Só páginas públicas de conteúdo (destino próprio, sem precisar de sessão).
// "/pedido-orcamento" não entra: é só um redireccionamento para a home
// (/#orcamento) e não tem conteúdo próprio para indexar.
const PAGINAS = [
  { path: "", priority: 1, changeFrequency: "weekly" as const },
  { path: "/como-funciona", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/trabalhe-connosco", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/termos", priority: 0.3, changeFrequency: "yearly" as const },
  { path: "/privacidade", priority: 0.3, changeFrequency: "yearly" as const },
  { path: "/cookies", priority: 0.3, changeFrequency: "yearly" as const },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return PAGINAS.map((p) => ({
    url: `${SITE_URL}${p.path}`,
    lastModified: now,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
}
