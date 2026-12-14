"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessao } from "@/lib/conta";
import { conteudoCorrespondeAoTipo } from "@/lib/file-validation";
import { notificarNovoParceiro } from "@/lib/email";

// Inscrição do parceiro — feita a partir da área de parceiro (/parceiro), com conta.
export async function inscreverProfissional(formData: FormData) {
  const sessao = await getSessao();
  if (!sessao || sessao.papel !== "profissional") redirect("/entrar?tipo=profissional");
  const nome = String(formData.get("nome") ?? "").trim().slice(0, 80);
  const empresa = String(formData.get("empresa") ?? "").trim().slice(0, 80);
  const nif = String(formData.get("nif") ?? "").trim();
  const telefone = String(formData.get("telefone") ?? "").trim().slice(0, 30);
  const email = sessao.email;
  const distrito = String(formData.get("distrito") ?? "").trim().slice(0, 40);
  const concelhosRaw = String(formData.get("concelhos") ?? "").trim();
  const anosRaw = formData.get("anos_experiencia");
  const temSeguro = formData.get("tem_seguro") === "sim";
  const apresentacao = String(formData.get("apresentacao") ?? "").trim().slice(0, 800);
  const portfolioLink = String(formData.get("portfolio_link") ?? "").trim().slice(0, 200);
  const servicos = formData.getAll("servicos").map((s) => String(s).slice(0, 40));
  const consent = formData.get("consent");
  const comprovativo = formData.get("comprovativo") as File | null;

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const nifOk = /^\d{9}$/.test(nif);
  const telDigitos = telefone.replace(/\D/g, "");
  const telefoneOk = telDigitos.length >= 9 && telDigitos.length <= 15 && !/^(\d)\1+$/.test(telDigitos);
  const ok =
    nome && nifOk && telefoneOk && emailOk && distrito && concelhosRaw &&
    servicos.length > 0 && anosRaw && apresentacao && consent === "1";
  if (!ok) redirect("/parceiro?erro=1");

  const concelhos = concelhosRaw.split(",").map((c) => c.trim()).filter(Boolean);
  const supabase = createAdminClient();
  const { data: existente } = await supabase.from("profissionais").select("id").eq("user_id", sessao.id).maybeSingle();
  if (existente) redirect("/parceiro");

  const { data: inserido, error } = await supabase
    .from("profissionais")
    .insert({
      nome,
      empresa: empresa || null,
      nif,
      telefone,
      email,
      distrito,
      concelhos,
      servicos,
      anos_experiencia: Number(anosRaw),
      tem_seguro: temSeguro,
      apresentacao,
      portfolio_link: portfolioLink || null,
      user_id: sessao.id,
    })
    .select("id")
    .single();

  if (error || !inserido) redirect("/parceiro?erro=1");

  await notificarNovoParceiro({
    id: inserido.id, nome, empresa: empresa || null, distrito, concelhos, anos_experiencia: Number(anosRaw),
  });

  // Resultado do upload do comprovativo: a inscrição é sempre aceite (o
  // comprovativo é opcional), mas se o ficheiro for inválido ou o envio para
  // o Storage falhar, isso tem de chegar ao profissional em vez de passar em
  // silêncio. Como o formulário usa a Server Action diretamente no `action`
  // do <form> (sem useActionState), o valor de retorno desta função não é lido
  // em lado nenhum — por isso o aviso viaja na própria URL de redirecionamento
  // (o mesmo padrão já usado aqui para "erro", "aceite", etc.) e a página de
  // destino (/parceiro) é que mostra a mensagem.
  let avisoComprovativo: string | null = null;

  if (comprovativo && comprovativo.size > 0) {
    const permitido = ["application/pdf", "image/jpeg", "image/png"].includes(comprovativo.type);
    const tamanhoOk = comprovativo.size <= 5 * 1024 * 1024;
    if (!permitido || !tamanhoOk) {
      avisoComprovativo = "formato";
    } else {
      const bytes = new Uint8Array(await comprovativo.arrayBuffer());
      // O Content-Type do upload é declarado pelo próprio remetente — confere
      // contra os bytes reais antes de guardar, para não aceitar um ficheiro
      // disfarçado de PDF/imagem.
      if (!conteudoCorrespondeAoTipo(bytes, comprovativo.type)) {
        avisoComprovativo = "formato";
      } else {
        const ext = comprovativo.type === "application/pdf" ? "pdf" : comprovativo.type === "image/png" ? "png" : "jpg";
        const path = `profissional_${inserido.id}/comprovativo.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("comprovativos")
          .upload(path, bytes, { contentType: comprovativo.type, upsert: true });
        if (uploadError) {
          avisoComprovativo = "envio";
        } else {
          await supabase.from("profissionais").update({ comprovativo_path: path }).eq("id", inserido.id);
        }
      }
    }
  }

  redirect(`/parceiro?inscrito=1${avisoComprovativo ? `&aviso_comprovativo=${avisoComprovativo}` : ""}`);
}
