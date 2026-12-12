// Escapa texto livre de utilizadores antes de ser interpolado em HTML (ex.:
// corpo de e-mails). Função pura, sem segredos nem APIs de servidor — por
// isso não leva "server-only", ao contrário dos módulos que a usam.
const ENTIDADES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(valor: string): string {
  return valor.replace(/[&<>"']/g, (c) => ENTIDADES[c]);
}
