// Teste de regressão (P1-2 / P2-4): confirma que um ficheiro com bytes
// divergentes do Content-Type declarado é rejeitado, e que um ficheiro
// genuíno do tipo declarado é aceite.
// Correr com: npx tsx tests/file-validation.test.ts
import { conteudoCorrespondeAoTipo } from "../src/lib/file-validation";

let falhas = 0;
function esperar(descricao: string, obtido: boolean, esperado: boolean) {
  const ok = obtido === esperado;
  console.log(`${ok ? "OK  " : "FALHOU"} ${descricao}`);
  if (!ok) falhas++;
}

const pdfReal = new TextEncoder().encode("%PDF-1.4\n...conteudo...");
const pngReal = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0]);
const jpegReal = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0]);
const htmlMalicioso = new TextEncoder().encode("<html><script>alert(document.cookie)</script></html>");

esperar("PDF real rotulado application/pdf é aceite", conteudoCorrespondeAoTipo(pdfReal, "application/pdf"), true);
esperar("PNG real rotulado image/png é aceite", conteudoCorrespondeAoTipo(pngReal, "image/png"), true);
esperar("JPEG real rotulado image/jpeg é aceite", conteudoCorrespondeAoTipo(jpegReal, "image/jpeg"), true);

esperar(
  "HTML disfarçado de application/pdf é REJEITADO",
  conteudoCorrespondeAoTipo(htmlMalicioso, "application/pdf"),
  false
);
esperar(
  "HTML disfarçado de image/png é REJEITADO",
  conteudoCorrespondeAoTipo(htmlMalicioso, "image/png"),
  false
);
esperar(
  "PDF real rotulado como image/jpeg (tipo errado) é REJEITADO",
  conteudoCorrespondeAoTipo(pdfReal, "image/jpeg"),
  false
);

esperar(
  "tipo sem assinatura conhecida (ex.: webp) não é bloqueado — cobertura parcial documentada",
  conteudoCorrespondeAoTipo(htmlMalicioso, "image/webp"),
  true
);

// Comparação explícita com o comportamento de antes da correção (só checava
// comprovativo.type, como estava em src/lib/actions/profissionais.ts): o
// mesmo HTML malicioso rotulado "application/pdf" passava despercebido.
const validacaoAntiga = (tipoDeclarado: string) =>
  ["application/pdf", "image/jpeg", "image/png"].includes(tipoDeclarado); // só o rótulo, sem olhar bytes
esperar(
  "validação ANTIGA aceitava o HTML malicioso só pelo rótulo (confirma que o teste pega o bug real)",
  validacaoAntiga("application/pdf"),
  true
);
esperar(
  "validação NOVA rejeita o mesmo ficheiro pelos bytes reais",
  conteudoCorrespondeAoTipo(htmlMalicioso, "application/pdf"),
  false
);

if (falhas > 0) {
  console.error(`\n${falhas} teste(s) falharam.`);
  process.exit(1);
}
console.log("\nTodos os testes passaram.");
