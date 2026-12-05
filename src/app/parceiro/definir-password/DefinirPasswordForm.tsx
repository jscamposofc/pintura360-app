"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export default function DefinirPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [ready, setReady] = useState(false);
  const [invalido, setInvalido] = useState(false);
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createBrowserSupabase();

    async function check() {
      const tokenHash = searchParams.get("token_hash");
      const type = searchParams.get("type");
      if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: type as "invite" | "recovery",
        });
        if (error) {
          setInvalido(true);
          setReady(true);
          return;
        }
      }
      const { data } = await supabase.auth.getSession();
      if (!data.session) setInvalido(true);
      setReady(true);
    }
    check();
  }, [searchParams]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (password.length < 8) return setErro("A palavra-passe tem de ter pelo menos 8 caracteres.");
    if (password !== password2) return setErro("As palavras-passe não coincidem.");
    setLoading(true);
    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return setErro("Não foi possível definir a palavra-passe. Tente novamente.");
    router.push("/parceiro/pedidos");
  }

  if (!ready) {
    return (
      <section className="section-sm">
        <div className="container center">
          <p className="muted">A validar o convite…</p>
        </div>
      </section>
    );
  }

  if (invalido) {
    return (
      <section className="section-sm">
        <div className="container" style={{ maxWidth: 420 }}>
          <div className="card">
            <h1 style={{ fontSize: "1.3rem" }}>Link inválido ou expirado</h1>
            <p className="muted">Peça à nossa equipa um novo convite, ou entre se já tiver definido a sua palavra-passe.</p>
            <a href="/parceiro/login" className="btn btn-orange btn-block" style={{ marginTop: 12 }}>Ir para o login</a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section-sm">
      <div className="container" style={{ maxWidth: 420 }}>
        <div className="card">
          <h1 style={{ fontSize: "1.3rem" }}>Defina a sua palavra-passe</h1>
          <p className="muted">É com ela que vai entrar no portal para ver e aceitar pedidos.</p>
          {erro && <div className="alert alert-error">{erro}</div>}
          <form onSubmit={onSubmit}>
            <div className="field">
              <label>Nova palavra-passe</label>
              <input type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div className="field">
              <label>Repetir palavra-passe</label>
              <input type="password" minLength={8} value={password2} onChange={(e) => setPassword2(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-orange btn-block" disabled={loading}>
              {loading ? "A guardar…" : "Guardar e entrar"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
