-- Tabela para credenciais de integrações externas (ex.: tokens do TikTok).
-- RLS ativo e sem políticas: só o service role (código do servidor) lê e escreve.
create table if not exists public.integracoes (
  nome text primary key,
  dados jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);

alter table public.integracoes enable row level security;

-- O projeto não dá privilégios por omissão a tabelas novas: o service role precisa deste grant.
grant select, insert, update, delete on table public.integracoes to service_role;
