import Image from "next/image";
import Link from "next/link";
import { WHATSAPP_NUMBER, WHATSAPP_DISPLAY } from "@/lib/opcoes";

// Rodapé do site original (pintura360.pt).
export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer id="contactos">
      <div className="wrap">
        <div className="footer-top">
          <div>
            <div className="footer-brand">
              <Image src="/logo.png" alt="Pintura360" className="footer-logo-img" width={700} height={162} />
            </div>
            <p className="footer-desc">
              Empresa de pintura profissional na Grande Lisboa. Qualidade, confiança e compromisso em cada detalhe.
            </p>
          </div>
          <div className="footer-col">
            <h3>Navegação</h3>
            <ul>
              <li><Link href="/#inicio">Início</Link></li>
              <li><Link href="/#sobre">Sobre Nós</Link></li>
              <li><Link href="/como-funciona">Como Funciona</Link></li>
              <li><Link href="/#projetos">Projetos</Link></li>
              <li><Link href="/trabalhe-connosco">Para Profissionais</Link></li>
              <li><Link href="/admin/login">Admin</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h3>Serviços</h3>
            <ul>
              <li><Link href="/#orcamento">Pintura Interior</Link></li>
              <li><Link href="/#orcamento">Pintura Exterior</Link></li>
              <li><Link href="/#orcamento">Pintura Comercial</Link></li>
              <li><Link href="/#orcamento">Calculadora</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h3>Contactos</h3>
            <ul>
              <li><a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer">{WHATSAPP_DISPLAY}</a></li>
              <li><Link href="/#orcamento">Pedir orçamento</Link></li>
              <li style={{ color: "var(--muted-dim)", fontSize: 12 }}>NIF: 519224809 · Grande Lisboa</li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {year} Pintura360. Todos os direitos reservados.</p>
          <p className="footer-legal">
            <Link href="/privacidade">Política de Privacidade</Link>
            <Link href="/cookies">Política de Cookies</Link>
            <Link href="/termos">Termos e Condições</Link>
            <Link href="/entrar">Área de cliente / parceiro</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
