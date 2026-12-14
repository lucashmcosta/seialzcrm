/** Nota nula/vazia vinda do Nammux (entrevista que confirmou tudo) vira texto padrão. */
export function notaCertificacao(note: unknown, interviewer: string): string {
  const texto = typeof note === "string" ? note.trim().slice(0, 1000) : "";
  return texto || `Certificado na entrevista por ${interviewer}`;
}

/** Chave única de `nammux_sync_events` (constraint nammux_sync_events_external_unique). */
export const INBOUND_LOG_CONFLICT = "organization_id,direction,external_event_id";

/**
 * O retrato que chegou é mais velho do que o que já está gravado?
 *
 * A comparação de datas só vale entre retratos do MESMO processo. Um negócio
 * pode passar a ser representado por outro processo (o caso foi arquivado e
 * ajuizado de novo, com outro número): aí as datas são de processos diferentes
 * e não dizem qual é mais recente. Troca de processo é sempre aceita — quem
 * decide qual processo representa o negócio é o Nammux.
 */
export function retratoDesatualizado(
  atual: { source_updated_at?: string | null; external_process_id?: string | null } | null | undefined,
  recebido: { sourceUpdatedAt: string | null; externalProcessId: string },
): boolean {
  if (!atual?.source_updated_at || !recebido.sourceUpdatedAt) return false;
  if (atual.external_process_id && atual.external_process_id !== recebido.externalProcessId) return false;
  return new Date(recebido.sourceUpdatedAt).getTime() < new Date(atual.source_updated_at).getTime();
}

const CAMPOS_SITUACAO = ["situation", "outcome_code", "outcome_name", "closed_at"] as const;

function textoOuNulo(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const texto = value.trim();
  return texto || null;
}

/**
 * Situação e desfecho do retrato, prontos para gravar.
 *
 * Retrato sem nenhum dos quatro campos (Nammux antes da migração dele) devolve
 * `{}`: a gravação não mexe nessas colunas e o processo segue como está
 * (ATIVO, pelo padrão da coluna). Com os campos, situação desconhecida vira
 * ATIVO e data fora do formato vira nula, para não derrubar a gravação.
 */
export function situacaoDoRetrato(process: Record<string, unknown>): {
  situation?: "ATIVO" | "ENCERRADO";
  outcome_code?: string | null;
  outcome_name?: string | null;
  closed_at?: string | null;
} {
  if (!CAMPOS_SITUACAO.some((campo) => campo in process)) return {};
  const situation = textoOuNulo(process.situation)?.toUpperCase() === "ENCERRADO" ? "ENCERRADO" : "ATIVO";
  const data = /^(\d{4}-\d{2}-\d{2})/.exec(textoOuNulo(process.closed_at) ?? "")?.[1] ?? null;
  // Volta e confere: 2026-02-30 vira 02/03 no Date, e o banco recusaria.
  const lida = data ? new Date(`${data}T00:00:00Z`) : null;
  const dataValida = !!lida && !isNaN(lida.getTime()) && lida.toISOString().slice(0, 10) === data;
  return {
    situation,
    outcome_code: textoOuNulo(process.outcome_code)?.toUpperCase() ?? null,
    outcome_name: textoOuNulo(process.outcome_name),
    closed_at: dataValida ? data : null,
  };
}

/**
 * Erro de coluna que o banco não tem: 42703 no Postgres, PGRST204 quando o
 * PostgREST não acha a coluna no cache do esquema.
 */
export function colunaInexistente(error: { code?: string | null } | null | undefined): boolean {
  return error?.code === "42703" || error?.code === "PGRST204";
}
