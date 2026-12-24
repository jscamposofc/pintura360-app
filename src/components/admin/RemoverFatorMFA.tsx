"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { removerFatorMFA } from "@/lib/actions/mfa";

export default function RemoverFatorMFA({ factorId }: { factorId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [aRemover, setARemover] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  if (!aRemover) {
    return (
      <button type="button" className="btn btn-outline-navy" onClick={() => setARemover(true)}>
        Remover autenticador
      </button>
    );
  }

  return (
    <div className="adm-form" style={{ marginTop: 12 }}>
      <p>Para remover, confirme um código atual da app autenticadora.</p>
      <label htmlFor="codigo-remover">Código de 6 dígitos</label>
      <input
        id="codigo-remover"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={codigo}
        onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
      />
      {erro && <div className="adm-warning">{erro}</div>}
      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          className="btn btn-outline-navy"
          disabled={pending || codigo.length !== 6}
          onClick={() =>
            startTransition(async () => {
              setErro(null);
              const r = await removerFatorMFA(factorId, codigo);
              if (!r.ok) {
                setErro(r.erro);
                return;
              }
              router.refresh();
            })
          }
        >
          {pending ? "A remover..." : "Confirmar remoção"}
        </button>
        <button type="button" className="btn btn-outline-navy" onClick={() => setARemover(false)} disabled={pending}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
