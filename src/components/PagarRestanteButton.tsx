"use client";

import { useState } from "react";
import { criarCheckoutRestante } from "@/lib/actions/pagamentos";

export default function PagarRestanteButton({
  pedidoId,
  referencia,
  valor,
}: {
  pedidoId: number;
  referencia: string;
  valor: number;
}) {
  const [aPagar, setAPagar] = useState(false);
  const [erro, setErro] = useState("");

  async function pagar() {
    if (aPagar) return;
    setErro("");
    setAPagar(true);
    try {
      const r = await criarCheckoutRestante(pedidoId, referencia);
      if (!r.ok) {
        setErro(r.erro);
        return;
      }
      window.location.href = r.url;
    } catch (err) {
      console.error(err);
      setErro("Não foi possível iniciar o pagamento. Tente novamente.");
    } finally {
      setAPagar(false);
    }
  }

  return (
    <div className="conta-restante">
      <p className="conta-restante-aviso">
        Trabalho concluído — falta pagar o restante de <strong>{Math.round(valor)} €</strong>.
      </p>
      {erro && <p className="conta-erro">{erro}</p>}
      <button type="button" className="btn btn-orange" onClick={pagar} disabled={aPagar}>
        {aPagar ? "A abrir pagamento…" : "Pagar o restante"}
      </button>
    </div>
  );
}
