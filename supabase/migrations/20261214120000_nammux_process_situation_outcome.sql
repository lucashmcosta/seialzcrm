-- Situação e desfecho do processo, vindos do retrato do Nammux
-- (process.snapshot.updated). Retrato antigo, sem os campos, conta como ATIVO.
-- Não altera o status comercial nem a etapa da oportunidade.

alter table public.nammux_process_snapshots
  add column if not exists situation text not null default 'ATIVO',
  add column if not exists outcome_code text,
  add column if not exists outcome_name text,
  add column if not exists closed_at date;

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conname = 'nammux_process_snapshots_situation_check'
       and conrelid = 'public.nammux_process_snapshots'::regclass
  ) then
    alter table public.nammux_process_snapshots
      add constraint nammux_process_snapshots_situation_check
      check (situation in ('ATIVO', 'ENCERRADO'));
  end if;
end $$;

comment on column public.nammux_process_snapshots.situation is
  'ATIVO ou ENCERRADO, como o Nammux manda no retrato. Retrato sem o campo fica ATIVO.';
comment on column public.nammux_process_snapshots.outcome_code is
  'Código do desfecho no Nammux (ACORDO_CUMPRIDO, IMPROCEDENTE, ...). Nulo enquanto o processo está ativo.';
comment on column public.nammux_process_snapshots.outcome_name is
  'Nome legível do desfecho, como veio do Nammux.';
comment on column public.nammux_process_snapshots.closed_at is
  'Data do encerramento no Nammux (só data).';
