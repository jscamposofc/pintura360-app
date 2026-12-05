"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createBrowserSessionClient } from "@/lib/supabase/browser";

export default function RedefinirForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [ready, setReady] = useState(false);
  const [invalido, setInvalido] = useState(false);
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const verificado = useRef(false);

  useEffect(() => {
    if (verificado.current) return;
    verificado.current = true;
    const supabase = createBrowserSessionClient();

    async function check() {
      const code = searchParams.get("code");
      const tokenHash = searchParams.get("token_hash");
      const type = searchParams.get("type");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setInvalido(true);
          setReady(true);
          return;
        }
      } else if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: type as "recovery" | "invite",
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
    const supabase = createBrowserSessionClient();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return setErro("Não foi possível definir a palavra-passe. Tente novamente.");
    const { data: { user } } = await supabase.auth.getUser();
    router.push(user?.app_metadata?.role === "profissional" ? "/parceiro" : "/cliente");
  }

  if (!ready) {
    return (
      <section className="conta-section">
        <div className="wrap center"><p className="muted">A validar o link…</p></div>
      </section>
    );
  }

  if (invalido) {
    return (
      <section className="conta-section">
        <div className="wrap" style={{ maxWidth: 420 }}>
          <div className="conta-card">
            <h2 style={{ fontSize: "1.3rem" }}>Link inválido ou expirado</h2>
            <p className="conta-nota">Peça um novo link de recuperação para continuar.</p>
            <a href="/entrar" className="btn btn-orange" style={{ marginTop: 12 }}>Ir para o login</a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="conta-section">
      <div className="wrap" style={{ maxWidth: 420 }}>
        <div className="conta-card">
          <h2 style={{ fontSize: "1.3rem" }}>Defina a sua nova palavra-passe</h2>
          {erro && <div className="conta-erro">{erro}</div>}
          <form onSubmit={onSubmit} className="conta-form">
            <div className="field">
              <label>Nova palavra-passe</label>
              <input type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div className="field">
              <label>Repetir palavra-passe</label>
              <input type="password" minLength={8} value={password2} onChange={(e) => setPassword2(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-orange" disabled={loading}>
              {loading ? "A guardar…" : "Guardar e entrar"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
