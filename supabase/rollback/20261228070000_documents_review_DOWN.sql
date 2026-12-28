drop index if exists public.documents_needs_review_idx;
alter table public.documents
  drop column if exists ai_reading,
  drop column if exists reviewed_by_user_id,
  drop column if exists reviewed_at,
  drop column if exists review_reason,
  drop column if exists needs_review;
