import { getMembro } from "@/lib/membro";
import { redirect } from "next/navigation";
import EnrolamentoMFA from "@/components/admin/EnrolamentoMFA";

export const metadata = { title: "Configurar autenticação de dois fatores — Pintura360" };
export const dynamic = "force-dynamic";

export default async function ConfigurarMFA() {
  const membro = await getMembro();
  if (!membro) redirect("/admin/login");

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Autenticação de dois fatores</h1>
          <p>Obrigatória para aceder ao painel de gestão.</p>
        </div>
      </div>
      <div className="adm-detail">
        <EnrolamentoMFA />
      </div>
    </>
  );
}
