export const metadata = {
  title: "Termos e Condições — Pintura360",
  description:
    "Condições de utilização da Pintura360: pedidos de orçamento, condições para profissionais parceiros, pagamentos e responsabilidades.",
  alternates: { canonical: "/termos" },
};

export default function Termos() {
  return (
    <section className="section-sm">
      <div className="container" style={{ maxWidth: 760 }}>
        <h1>Termos e Condições</h1>
        <p className="muted">Última atualização: 23 de dezembro de 2026</p>

        <h2>1. O que é a Pintura360</h2>
        <p>A Pintura360 é uma plataforma de intermediação que liga clientes que procuram serviços de pintura a profissionais de pintura parceiros independentes e verificados, prestando serviços de estimativa, seleção do profissional, coordenação do projeto, acompanhamento e processamento de pagamentos. A Pintura360 não é, ela própria, a empresa que executa os trabalhos de pintura.</p>

        <h2>2. Pedidos de orçamento (Clientes)</h2>
        <p>Ao submeter um pedido, o cliente autoriza a Pintura360 a partilhar os detalhes do projeto com profissionais parceiros da sua zona, para efeitos de elaboração de proposta. A atribuição final do trabalho a um profissional específico é feita pela Pintura360, podendo considerar preferências indicadas pelo cliente, consoante disponibilidade.</p>

        <h2>3. Estimativas</h2>
        <p>Os valores apresentados na calculadora do site são estimativas indicativas, com IVA incluído, e não constituem proposta vinculativa. O preço final consta da proposta confirmada com o cliente antes da reserva, depois de validado o estado das superfícies e os detalhes do trabalho (por fotografias ou visita técnica).</p>

        <h2>4. Condições para Profissionais Parceiros</h2>
        <p>Para se inscrever, o profissional deve fornecer dados verdadeiros, incluindo NIF e, quando solicitado, comprovativo de atividade e seguro aplicável. A Pintura360 reserva-se o direito de recusar, suspender ou remover a qualquer momento um perfil que não cumpra os critérios de verificação ou que receba avaliações insatisfatórias recorrentes.</p>

        <h2>5. Contactos e intermediação</h2>
        <p>Os contactos diretos entre cliente e profissional só são partilhados depois de um pedido ser confirmado e atribuído através da plataforma. É proibido contornar a plataforma para negociar diretamente trabalhos originados através da Pintura360.</p>

        <h2>6. Reserva e pagamento</h2>
        <p>O pagamento de cada trabalho é dividido em duas partes: um sinal de 50% do valor confirmado, a pagar no momento da reserva (reembolsável até 48h antes do início do trabalho), e o restante de 50%, a pagar após a conclusão do trabalho e confirmação de satisfação pelo cliente. Ambas as partes podem ser pagas através da plataforma de pagamentos Stripe (cartão, Multibanco, MB WAY ou Klarna) ou por transferência bancária direta para a conta da Pintura360, com confirmação manual pela nossa equipa. O valor é entregue ao profissional apenas depois de confirmado o pagamento total (sinal e restante) e após autorização expressa da Pintura360.</p>

        <h2>7. Faturação</h2>
        <p>A fatura do serviço de pintura é emitida pelo profissional parceiro que executa o trabalho. A Pintura360 não é a entidade faturante desse serviço.</p>

        <h2>8. Garantia</h2>
        <p>A garantia da execução é prestada pelo profissional parceiro, pelo prazo de 2 anos a contar da conclusão do serviço. A Pintura360 acompanha reclamações junto do profissional e pode intervir na resolução da situação, incluindo eventual substituição do profissional durante a execução, nos termos prometidos no site.</p>

        <h2>9. Responsabilidade</h2>
        <p>A execução do serviço de pintura é da exclusiva responsabilidade do profissional parceiro atribuído. A Pintura360 atua como intermediária e facilitadora do processo, acompanhando a situação junto do profissional em caso de reclamação, nos termos da cláusula de Garantia acima.</p>

        <h2>10. Alterações aos termos</h2>
        <p>A Pintura360 pode atualizar estes termos a qualquer momento, sendo a versão em vigor sempre a publicada nesta página.</p>

        <h2>11. Contacto</h2>
        <p><a href="mailto:geral@pintura360.pt">geral@pintura360.pt</a> · Telefone/WhatsApp: +351 928 395 988 · Segunda a sexta, 09h–18h</p>
      </div>
    </section>
  );
}
