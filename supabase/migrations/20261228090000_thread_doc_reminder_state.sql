-- Cobrança de documentos pelo agente: passos já feitos desde a última mensagem da cliente.
-- { "anchor": "<timestamptz>", "done": [0, 2] }. Nulo = nenhum lembrete feito.
alter table public.message_threads add column if not exists ai_doc_reminder_state jsonb;
comment on column public.message_threads.ai_doc_reminder_state is
  'Cobrança de documentos (agent-followups): {anchor, done[]} — passos de tool_settings.read_documents.reminders já feitos desde anchor.';
