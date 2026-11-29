import Link from "next/link";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer" id="contactos">
      <div className="container footer-grid">
        <div>
          <div className="footer-logo"><img src="/logo.png" alt="Pintura360" /></div>
          <p style={{ fontSize: ".88rem", maxWidth: 280 }}>
            Pintura profissional na Grande Lisboa, com profissionais verificados. Qualidade, confiança e compromisso em cada detalhe.
          </p>
        </div>
        <div>
          <h4>Navegação</h4>
          <ul>
            <li><Link href="/">Início</Link></li>
            <li><Link href="/como-funciona">Como funciona</Link></li>
            <li><Link href="/#metodo">O nosso método</Link></li>
            <li><Link href="/#projetos">Projetos</Link></li>
            <li><Link href="/pedido-orcamento">Pedir orçamento</Link></li>
          </ul>
        </div>
        <div>
          <h4>Serviços</h4>
          <ul>
            <li><Link href="/pedido-orcamento?servico=Interiores">Pintura Interior</Link></li>
            <li><Link href="/pedido-orcamento?servico=Exteriores">Pintura Exterior</Link></li>
            <li><Link href="/pedido-orcamento?servico=Comercial">Comercial</Link></li>
            <li><Link href="/pedido-orcamento?servico=Estuque%2FPladur">Reparações</Link></li>
            <li><Link href="/#orcamento">Calculadora</Link></li>
          </ul>
        </div>
        <div>
          <h4>Para Profissionais</h4>
          <ul>
            <li><Link href="/trabalhe-connosco">Inscrever a minha empresa</Link></li>
            <li><Link href="/termos">Termos para parceiros</Link></li>
          </ul>
        </div>
        <div>
          <h4>Contactos</h4>
          <ul>
            <li><a href="https://wa.me/351928358968" target="_blank" rel="noopener noreferrer">+351 928 358 968 (WhatsApp)</a></li>
            <li><Link href="/pedido-orcamento">Pedir orçamento</Link></li>
            <li>NIF: 519224809 · Grande Lisboa</li>
          </ul>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {year} Pintura360. Todos os direitos reservados.</span>
        <span className="footer-legal">
          <Link href="/privacidade">Política de Privacidade</Link>
          <Link href="/cookies">Política de Cookies</Link>
          <Link href="/termos">Termos e Condições</Link>
          <Link href="/admin/login" className="footer-admin">Área reservada</Link>
        </span>
      </div>
    </footer>
  );
}
