// Normaliza texto para comparações tolerantes a maiúsculas/minúsculas, acentos
// e espaços a mais — por exemplo, comparar o concelho escrito livremente pelo
// cliente no pedido de orçamento com os concelhos selecionados pelo
// profissional. Não resolve sinónimos (ex.: "Lisboa" vs "Lx"), só a
// formatação do texto.
export function normalizarTexto(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
}
