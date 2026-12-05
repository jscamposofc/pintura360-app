import { loginParceiro } from "@/lib/actions/parceiro";

export const metadata = { title: "Entrar — Portal do Profissional — Pintura360" };

export default async function ParceiroLogin({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const sp = await searchParams;
  return (
    <section className="section-sm">
      <div className="container" style={{ maxWidth: 420 }}>
        <div className="card">
          <h1 style={{ fontSize: "1.4rem" }}>Portal do Profissional</h1>
          <p className="muted">Entre para ver pedidos disponíveis na sua zona.</p>
          {sp.erro && <div className="alert alert-error">Credenciais incorretas.</div>}
          <form action={loginParceiro}>
            <div className="field">
              <label>Email</label>
              <input type="email" name="email" required autoFocus />
            </div>
            <div className="field">
              <label>Palavra-passe</label>
              <input type="password" name="password" required />
            </div>
            <button type="submit" className="btn btn-orange btn-block">Entrar</button>
          </form>
          <p className="muted" style={{ fontSize: ".85rem", marginTop: 16 }}>
            Ainda não tem conta? É criada automaticamente por convite por email quando a sua
            inscrição em <a href="/trabalhe-connosco">Trabalhe Connosco</a> é aprovada.
          </p>
        </div>
      </div>
    </section>
  );
}
