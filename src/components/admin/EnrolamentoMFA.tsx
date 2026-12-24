"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { confirmarEnrolamentoMFA, iniciarEnrolamentoMFA } from "@/lib/actions/mfa";

export default function EnrolamentoMFA({ aoConcluir }: { aoConcluir?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [passo, setPasso] = useState<"inicial" | "qr" | "concluido">("inicial");
  const [dados, setDados] = useState<{ factorId: string; qrCode: string; segredo: string } | null>(null);
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  function iniciar() {
    setErro(null);
    startTransition(async () => {
      const r = await iniciarEnrolamentoMFA();
      if (!r.ok) {
        setErro(r.erro);
        return;
      }
      setDados({ factorId: r.factorId, qrCode: r.qrCode, segredo: r.segredo });
      setPasso("qr");
    });
  }

  function confirmar() {
    if (!dados) return;
    setErro(null);
    startTransition(async () => {
      const r = await confirmarEnrolamentoMFA(dados.factorId, codigo);
      if (!r.ok) {
        setErro(r.erro);
        return;
      }
      setPasso("concluido");
      router.push(aoConcluir ?? "/admin/conta");
      router.refresh();
    });
  }

  if (passo === "inicial") {
    return (
      <div className="adm-card adm-form">
        <h2>Autenticação de dois fatores</h2>
        <p>Nenhum autenticador registado. É obrigatório para aceder ao painel de gestão.</p>
        {erro && <div className="adm-warning">{erro}</div>}
        <button type="button" className="btn btn-orange" onClick={iniciar} disabled={pending}>
          {pending ? "A preparar..." : "Começar registo"}
        </button>
      </div>
    );
  }

  if (passo === "qr" && dados) {
    return (
      <div className="adm-card adm-form">
        <h2>Ligar app autenticadora</h2>
        <p>Digitalize este código com a Google Authenticator, Microsoft Authenticator, Authy, ou semelhante.</p>
        {/* data.totp.qr_code já vem como um data: URI completo e pronto a
            usar — não precisa (nem deve levar) mais nenhum processamento. */}
        <img
          src={dados.qrCode}
          alt="Código QR para configurar o autenticador"
          width={200}
          height={200}
        />
        <p>Não consegue digitalizar? Introduza manualmente este código:</p>
        <code style={{ wordBreak: "break-all", display: "block", padding: "8px 12px", background: "#F4F6FA", borderRadius: 8 }}>
          {dados.segredo}
        </code>
        <label htmlFor="codigo-mfa">Código de 6 dígitos da app</label>
        <input
          id="codigo-mfa"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
        />
        {erro && <div className="adm-warning">{erro}</div>}
        <button type="button" className="btn btn-orange" onClick={confirmar} disabled={pending || codigo.length !== 6}>
          {pending ? "A confirmar..." : "Confirmar e ativar"}
        </button>
      </div>
    );
  }

  return (
    <div className="adm-card adm-form">
      <div className="adm-flash">Autenticador ativado.</div>
    </div>
  );
}
