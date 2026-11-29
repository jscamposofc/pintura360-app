"use client";

import { useEffect, useRef, useState } from "react";
import { CONCELHOS_POR_DISTRITO, DISTRITOS } from "@/lib/concelhos";

// Distrito + concelhos onde o profissional atua. Os concelhos escolhem-se numa lista
// (vários de uma vez) e são enviados como "Cascais, Oeiras, …" no campo "concelhos".
export default function SeletorZona() {
  const [distrito, setDistrito] = useState("");
  const [escolhidos, setEscolhidos] = useState<string[]>([]);
  const [outros, setOutros] = useState("");
  const obrigatorio = useRef<HTMLInputElement>(null);

  // Mensagem do navegador quando se tenta submeter sem concelhos.
  useEffect(() => {
    obrigatorio.current?.setCustomValidity(escolhidos.length ? "" : "Selecione pelo menos um concelho.");
  }, [escolhidos, distrito]);

  const lista = CONCELHOS_POR_DISTRITO[distrito] ?? [];
  const todos = lista.length > 0 && escolhidos.length === lista.length;

  function mudarDistrito(d: string) {
    setDistrito(d);
    setEscolhidos([]);
  }
  function alternar(c: string) {
    setEscolhidos((atual) => (atual.includes(c) ? atual.filter((x) => x !== c) : [...atual, c]));
  }

  return (
    <>
      <div className="field">
        <label htmlFor="distrito">Distrito principal *</label>
        <select id="distrito" name="distrito" required value={distrito} onChange={(e) => mudarDistrito(e.target.value)}>
          <option value="">Selecione…</option>
          {DISTRITOS.map((d) => <option key={d}>{d}</option>)}
        </select>
      </div>

      <div className="field">
        <label id="concelhos-label">Concelhos onde atua *</label>
        {!distrito && <p className="hint" style={{ marginTop: 0 }}>Escolha primeiro o distrito.</p>}

        {distrito === "Outro" && (
          <input type="text" name="concelhos" required value={outros} onChange={(e) => setOutros(e.target.value)} placeholder="Ex: Coimbra, Leiria" aria-labelledby="concelhos-label" />
        )}

        {lista.length > 0 && (
          <>
            <div className="concelho-acoes">
              <span className="hint" style={{ margin: 0 }}>
                {escolhidos.length ? `${escolhidos.length} selecionado${escolhidos.length > 1 ? "s" : ""}` : "Selecione um ou mais"}
              </span>
              <button type="button" className="concelho-todos" onClick={() => setEscolhidos(todos ? [] : [...lista])}>
                {todos ? "Limpar" : "Selecionar todos"}
              </button>
            </div>
            <div className="concelho-grid" role="group" aria-labelledby="concelhos-label" style={{ position: "relative" }}>
              {lista.map((c) => (
                <label key={c} className={`concelho-chip ${escolhidos.includes(c) ? "on" : ""}`}>
                  <input type="checkbox" checked={escolhidos.includes(c)} onChange={() => alternar(c)} />
                  {c}
                </label>
              ))}
            {/* Valor enviado ao servidor + validação "obrigatório" do navegador */}
            <input
              ref={obrigatorio}
              className="concelho-obrigatorio"
              name="concelhos"
              required
              tabIndex={-1}
              onChange={() => {}}
              value={escolhidos.join(", ")}
              aria-hidden="true"
            />
            </div>
          </>
        )}
      </div>
    </>
  );
}
