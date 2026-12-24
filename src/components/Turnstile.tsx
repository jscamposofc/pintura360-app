"use client";

import { useEffect, useId, useRef, useState } from "react";

// .trim() por segurança — um espaço ou quebra de linha invisível colado por
// engano na variável de ambiente faz a Cloudflare rejeitar a chave com o
// erro 400020 ("Invalid sitekey"), mesmo que pareça igual a olho nu.
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js";

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string;
      remove: (widgetId: string) => void;
    };
  }
}

function carregarScript(): Promise<void> {
  if (document.querySelector(`script[src="${SCRIPT_SRC}"]`)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("falha ao carregar o Turnstile"));
    document.head.appendChild(script);
  });
}

// Widget de verificação anti-bot (Cloudflare Turnstile) + botão de
// submissão do formulário. O botão fica desativado até o código estar
// pronto — sem isto, o preenchimento automático do browser (email/password
// gravados) deixa tudo pronto a enviar antes da verificação em segundo
// plano terminar, e o envio falha sempre que a pessoa clica logo a seguir.
// Sem NEXT_PUBLIC_TURNSTILE_SITE_KEY configurada, não renderiza o widget e
// o botão fica sempre ativo (degradação segura).
export default function Turnstile({ children, className }: { children: React.ReactNode; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const id = useId();
  const [pronto, setPronto] = useState(!SITE_KEY);

  useEffect(() => {
    if (!SITE_KEY || !containerRef.current) return;
    let cancelado = false;
    // Rede lenta ou uma extensão a bloquear o script não pode deixar o
    // botão desativado para sempre.
    const tempoLimite = setTimeout(() => setPronto(true), 5000);

    carregarScript()
      .then(() => {
        if (cancelado || !containerRef.current || !window.turnstile) return;
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: SITE_KEY,
          appearance: "interaction-only", // invisível, só aparece se a Cloudflare pedir um desafio
          "response-field-name": "cf-turnstile-response",
          callback: () => setPronto(true),
          "error-callback": () => setPronto(true),
          "timeout-callback": () => setPronto(true),
        });
      })
      .catch((err) => {
        console.error("Turnstile:", err);
        setPronto(true);
      });

    return () => {
      cancelado = true;
      clearTimeout(tempoLimite);
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
      }
    };
  }, []);

  return (
    <>
      {SITE_KEY && <div ref={containerRef} id={`turnstile-${id}`} />}
      <button type="submit" className={className} disabled={!pronto}>
        {children}
      </button>
    </>
  );
}
