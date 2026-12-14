import type { Metadata } from "next";
import { redirect } from "next/navigation";

// O pedido de orçamento vive agora na página inicial (#orcamento), como no site original.
// Nota: como esta página só redireciona (nunca chega a mostrar HTML), os motores
// de busca recebem um redirecionamento e não este metadata — fica aqui só por
// coerência, caso o redireccionamento seja removido no futuro.
export const metadata: Metadata = {
  title: "Pedir Orçamento de Pintura — Pintura360",
  description:
    "Peça já o seu orçamento de pintura grátis e sem compromisso. Indique a área, o tipo de serviço e receba uma estimativa em minutos.",
};

export default function PedidoOrcamento() {
  redirect("/#orcamento");
}
