-- Índice da central de notificações (20261216120000). A tabela tem ~1,1 mi de linhas e recebe INSERT a cada
-- mensagem recebida: CONCURRENTLY para não travar a escrita. Precisa rodar sozinho, fora de transação.
-- O predicado é o mesmo das RPCs notifications_center_*_v1.
-- Rollback: DROP INDEX CONCURRENTLY IF EXISTS public.idx_notifications_center;
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_notifications_center
  ON public.notifications (user_id, created_at DESC)
  WHERE type <> ALL ('{whatsapp_message,new_message,handoff}'::text[]);
