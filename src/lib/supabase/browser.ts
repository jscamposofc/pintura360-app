import { createClient } from "@supabase/supabase-js";
import { createBrowserClient as createSsrBrowserClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/env";

// Cliente com sessão (cookies), para uso no browser em páginas que processam
// links de email do Supabase Auth (recuperação de password, convites) — ao
// contrário do createBrowserClient() abaixo, este mantém e sincroniza a
// sessão em cookies para o servidor também a reconhecer.
export function createBrowserSessionClient() {
  return createSsrBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

// Cliente público (chave anon), usado no browser só para enviar fotografias
// para URLs assinadas pelo servidor. Não tem acesso de leitura a nenhuma tabela.
export function createBrowserClient() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
