-- "A conferir" nos documentos guardados pelo agente, e o que o leitor viu em cada um.
-- Aditivo: documentos existentes ficam com needs_review = false e ai_reading = null.
alter table public.documents
  add column if not exists needs_review boolean not null default false,
  add column if not exists review_reason text,
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by_user_id uuid references public.users(id) on delete set null,
  add column if not exists ai_reading jsonb;

comment on column public.documents.needs_review is 'Guardado pelo agente e ainda não conferido pela equipe.';
comment on column public.documents.ai_reading is 'Saída do leitor de documentos (tipo, lado, legível, cortado, giro...), sem o arquivo.';

create index if not exists documents_needs_review_idx
  on public.documents (organization_id)
  where needs_review and is_current;
