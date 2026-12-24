import { getMembro } from "@/lib/membro";
import { redirect } from "next/navigation";
import { verificarCodigoMFA } from "@/lib/actions/mfa";

export const metadata = { title: "Verificação em dois passos — Pintura360" };
export const dynamic = "force-dynamic";

const ERROS: Record<string, string> = {
  codigo: "Código inválido. Tente novamente.",
  falha: "Não foi possível validar agora. Tente novamente.",
};

export default async function VerificarMFA({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const membro = await getMembro();
  if (!membro) redirect("/admin/login");
  const sp = await searchParams;

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Verificação em dois passos</h1>
          <p>Introduza o código atual da sua app autenticadora.</p>
        </div>
      </div>
      <div className="adm-detail">
        <form action={verificarCodigoMFA} className="adm-card adm-form">
          {sp.erro && <div className="adm-warning">{ERROS[sp.erro] ?? "Erro."}</div>}
          <label htmlFor="codigo">Código de 6 dígitos</label>
          <input id="codigo" name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus />
          <button type="submit" className="btn btn-orange">Verificar</button>
        </form>
      </div>
    </>
  );
}
