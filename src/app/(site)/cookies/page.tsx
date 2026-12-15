export const metadata = {
  title: "Política de Cookies — Pintura360",
  description:
    "Saiba que cookies a Pintura360 utiliza no site e como pode gerir ou eliminar essas preferências no seu navegador.",
  alternates: { canonical: "/cookies" },
};

export default function Cookies() {
  return (
    <section className="section-sm">
      <div className="container" style={{ maxWidth: 760 }}>
        <h1>Política de Cookies</h1>
        <div className="alert alert-info">Modelo inicial — deve ser revisto por um jurista antes da publicação definitiva.</div>
        <h2>O que são cookies</h2>
        <p>Pequenos ficheiros guardados no seu dispositivo que ajudam o site a funcionar corretamente.</p>
        <h2>Cookies utilizados neste site</h2>
        <p>Este site usa um cookie técnico de sessão (Supabase Auth) apenas na área de administração, para manter a sessão do administrador autenticado. Não utilizamos cookies de publicidade nem de análise de terceiros. Caso sejam adicionadas ferramentas de analítica no futuro, esta política será atualizada.</p>
        <h2>Como gerir cookies</h2>
        <p>Pode gerir ou eliminar cookies nas definições do seu navegador a qualquer momento.</p>
      </div>
    </section>
  );
}
