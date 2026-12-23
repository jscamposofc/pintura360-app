-- Tabela para credenciais de integrações externas (ex.: tokens do TikTok).
-- RLS ativo e sem políticas: só o service role (código do servidor) lê e escreve.
create table if not exists public.integracoes (
  nome text primary key,
  dados jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);

alter table public.integracoes enable row level security;
