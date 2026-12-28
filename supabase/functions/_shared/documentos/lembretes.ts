// Cobrança dos documentos que faltam (agente com "Conferir documentos").
// Passos em tool_settings.read_documents.reminders, contados da última mensagem da cliente (ou da
// passagem para o agente, se ela ainda não escreveu): qualquer resposta dela recomeça a contagem.
// Tipos de passo:
//   - text: lembrete escrito pelo agente, só com a janela de 24 h aberta (senão o passo é pulado);
//   - template: modelo aprovado pela Meta (fora da janela), com as variáveis da cliente;
//   - handoff: a conversa vai para a equipe com a nota.
// Só das 8h às 20h. Para quando a equipe fala com a cliente, quando chega tudo ou quando a conversa sai do agente.

export type ReminderKind = "text" | "template" | "handoff";
export type ReminderVariable = "first_name" | "missing";

export interface ReminderStep {
  after_hours: number;
  kind: ReminderKind;
  template_id?: string;
  /** Variável do modelo ({{1}}, {{2}}) → o que vai nela. */
  variables?: Record<string, ReminderVariable>;
  /** Nota para a equipe no passo handoff. */
  summary?: string;
}

export interface ReminderState {
  anchor: string;
  done: number[];
  /** Qual cobrança (documentos, contrato): estado de outra cobrança não vale. Ausente = documentos. */
  scope?: string;
  /** Quando o último passo foi feito: o próximo espera o intervalo entre os dois passos. */
  last_at?: string;
}

export const DOCUMENTS_SCOPE = "documents";

const VARIABLES = new Set<ReminderVariable>(["first_name", "missing"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Passos válidos, em ordem de tempo. Passo de modelo sem modelo é descartado. */
export function parseReminders(raw: unknown): ReminderStep[] {
  if (!Array.isArray(raw)) return [];
  const out: ReminderStep[] = [];
  for (const r of raw as any[]) {
    const hours = Number(r?.after_hours);
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24 * 60) continue;
    if (r?.kind === "text") out.push({ after_hours: hours, kind: "text" });
    else if (r?.kind === "template" && typeof r.template_id === "string" && UUID.test(r.template_id)) {
      const variables: Record<string, ReminderVariable> = {};
      for (const [k, v] of Object.entries(r.variables ?? {})) if (VARIABLES.has(v as ReminderVariable)) variables[k] = v as ReminderVariable;
      out.push({ after_hours: hours, kind: "template", template_id: r.template_id, variables });
    } else if (r?.kind === "handoff") {
      const summary = typeof r.summary === "string" && r.summary.trim() ? r.summary.trim().slice(0, 500) : undefined;
      out.push({ after_hours: hours, kind: "handoff", ...(summary ? { summary } : {}) });
    }
  }
  return out.sort((a, b) => a.after_hours - b.after_hours);
}

/** Ponto de partida da contagem: a última mensagem da cliente ou a passagem para o agente, o que for mais recente. */
export function reminderAnchor(lastInboundAt: string | null, handoffAt: string | null): string | null {
  const times = [lastInboundAt, handoffAt].filter((t): t is string => !!t && Number.isFinite(Date.parse(t)));
  if (!times.length) return null;
  return times.reduce((a, b) => (Date.parse(a) >= Date.parse(b) ? a : b));
}

export interface ReminderInput {
  steps: ReminderStep[];
  state: ReminderState | null;
  anchor: string;
  now: number;
  /** Hora local (0–23) no fuso do agente. */
  localHour: number;
  /** Janela de 24 h do WhatsApp aberta (a cliente escreveu há menos de 23 h). */
  windowOpen: boolean;
  scope?: string;
}

const sameRun = (state: ReminderState | null, anchor: string, scope: string) =>
  !!state && state.anchor === anchor && (state.scope ?? DOCUMENTS_SCOPE) === scope;

export type ReminderDecision =
  | { action: "wait" }
  | { action: "skip"; index: number }
  | { action: "run"; index: number; step: ReminderStep };

/** Próximo passo a fazer agora. Os passos já feitos desde o ponto de partida ficam no estado. */
export function decideReminder(i: ReminderInput): ReminderDecision {
  const scope = i.scope ?? DOCUMENTS_SCOPE;
  const current = sameRun(i.state, i.anchor, scope) ? i.state! : null;
  const done = current?.done ?? [];
  const start = Date.parse(i.anchor);
  for (const [index, step] of i.steps.entries()) {
    if (done.includes(index)) continue;
    if (i.now < start + step.after_hours * 3600_000) return { action: "wait" };
    // Passos vencidos juntos (ex.: cobrança que começou atrasada) não saem em sequência:
    // entre um e o seguinte, o mesmo intervalo que existe entre eles na configuração.
    const prev = index > 0 ? i.steps[index - 1] : null;
    if (prev && current?.last_at && i.now < Date.parse(current.last_at) + (step.after_hours - prev.after_hours) * 3600_000) {
      return { action: "wait" };
    }
    // Texto livre só cabe na janela; fora dela, o passo some e o próximo (modelo) cobre.
    if (step.kind === "text" && !i.windowOpen) return { action: "skip", index };
    if (i.localHour < 8 || i.localHour >= 20) return { action: "wait" };
    return { action: "run", index, step };
  }
  return { action: "wait" };
}

/** Novo estado depois de fazer (ou pular) um passo. */
export function markDone(state: ReminderState | null, anchor: string, index: number, opts: { scope?: string; at?: string } = {}): ReminderState {
  const scope = opts.scope ?? DOCUMENTS_SCOPE;
  const done = sameRun(state, anchor, scope) ? state!.done : [];
  return {
    anchor,
    done: [...new Set([...done, index])].sort((a, b) => a - b),
    ...(scope !== DOCUMENTS_SCOPE ? { scope } : {}),
    ...(opts.at ? { last_at: opts.at } : {}),
  };
}

/** "a, b e c" para caber na frase do modelo. */
export function joinMissing(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}

export function templateValues(step: ReminderStep, firstName: string, missing: string[]): Record<string, string> | null {
  const values: Record<string, string> = {};
  for (const [key, what] of Object.entries(step.variables ?? {})) {
    const v = what === "first_name" ? firstName.trim() : joinMissing(missing);
    if (!v) return null; // A Meta recusa variável vazia.
    values[key] = v;
  }
  return values;
}

/** Instrução do lembrete em texto livre (dentro da janela). */
export function reminderInstruction(missing: string[]): string {
  return "[Lembrete automático: a cliente ainda não mandou os documentos que faltam: " + missing.join("; ") + ". " +
    "Escreva uma mensagem curta e gentil lembrando, sem cobrar nem pressionar, e ofereça ajuda se ela tiver dificuldade para tirar a foto ou encontrar algum deles. " +
    "Não repita o que já disse antes com as mesmas palavras.]";
}
