// Teste de regressão (P1-1): confirma que entrada de utilizador interpolada
// em HTML de e-mail não é interpretada como markup.
// Correr com: npx tsx tests/html-escape.test.ts
import { escapeHtml } from "../src/lib/html-escape";

let falhas = 0;
function esperar(descricao: string, obtido: unknown, esperado: unknown) {
  const ok = obtido === esperado;
  console.log(`${ok ? "OK  " : "FALHOU"} ${descricao}`);
  if (!ok) {
    console.error(`  esperado: ${JSON.stringify(esperado)}`);
    console.error(`  obtido:   ${JSON.stringify(obtido)}`);
    falhas++;
  }
}

esperar(
  "escapa <script> em payload malicioso",
  escapeHtml('<script>alert(1)</script>'),
  "&lt;script&gt;alert(1)&lt;/script&gt;"
);

esperar(
  "escapa link malicioso com aspas",
  escapeHtml(`<a href="https://evil.example">Clique aqui</a>`),
  "&lt;a href=&quot;https://evil.example&quot;&gt;Clique aqui&lt;/a&gt;"
);

esperar(
  "mantém nome normal inalterado",
  escapeHtml("João D'Ávila"),
  "João D&#39;Ávila"
);

esperar("escapa & isolado", escapeHtml("Tintas & Pinturas"), "Tintas &amp; Pinturas");

// Comparação explícita com o comportamento de antes da correção (interpolação
// direta, sem escaping, como estava em src/lib/email.ts): demonstra que o
// mesmo caso falharia com o código antigo e passa com a função nova.
const payload = '<img src=x onerror=alert(1)>';
const comportamentoAntigo = (nome: string) => `<p>Olá ${nome},</p>`; // como era antes
esperar(
  "comportamento ANTIGO deixava o payload intacto (confirma que o teste pega o bug real)",
  comportamentoAntigo(payload).includes("<img src=x onerror=alert(1)>"),
  true
);
esperar(
  "comportamento NOVO (com escapeHtml) neutraliza o mesmo payload",
  `<p>Olá ${escapeHtml(payload)},</p>`.includes("<img src=x onerror=alert(1)>"),
  false
);

if (falhas > 0) {
  console.error(`\n${falhas} teste(s) falharam.`);
  process.exit(1);
}
console.log("\nTodos os testes passaram.");
