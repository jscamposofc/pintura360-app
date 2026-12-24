"use client";

import { useEffect, useId, useRef } from "react";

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

// Widget de verificação anti-bot (Cloudflare Turnstile). Sem
// NEXT_PUBLIC_TURNSTILE_SITE_KEY configurada, não renderiza nada — o
// formulário continua a funcionar sem captcha (degradação segura, até as
// chaves serem criadas).
export default function Turnstile() {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const id = useId();

  useEffect(() => {
    if (!SITE_KEY || !containerRef.current) return;
    // TEMPORÁRIO (diagnóstico do erro 400020) — a site key é pública, não há
    // problema em aparecer na consola. Remover depois de confirmado.
    console.log("Turnstile site key em uso:", JSON.stringify(SITE_KEY), "comprimento:", SITE_KEY.length);
    let cancelado = false;

    carregarScript()
      .then(() => {
        if (cancelado || !containerRef.current || !window.turnstile) return;
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: SITE_KEY,
          appearance: "interaction-only", // invisível, só aparece se a Cloudflare pedir um desafio
          "response-field-name": "cf-turnstile-response",
        });
      })
      .catch((err) => console.error("Turnstile:", err));

    return () => {
      cancelado = true;
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
      }
    };
  }, []);

  if (!SITE_KEY) return null;
  return <div ref={containerRef} id={`turnstile-${id}`} />;
}
