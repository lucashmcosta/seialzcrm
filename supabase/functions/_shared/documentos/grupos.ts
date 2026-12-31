// Grupos de documentos pedidos pelo agente (tool_settings.read_documents) e o que ainda falta.
// Funções puras, sem dependências: usadas pelo agente e pela saída de dados (data-export).

export interface DocGroup {
  label: string;
  /** Qualquer um destes códigos atende o grupo (ex.: RG ou CNH). */
  any_of: string[];
  /** Só pede quando o campo personalizado (nome interno) tem um destes valores. Sem condição = sempre. */
  when?: { field: string; in: string[] };
}

export interface ReadDocumentsSettings {
  model?: string;
  groups: DocGroup[];
  single_side_ok?: string[];
  review_all?: boolean;
  /** Nota para a equipe quando tudo chega e a conversa volta para ela. */
  complete_summary?: string;
  /** Tipos em que vale captura de tela do aplicativo ou site da empresa (ex.: comprovante de residência). */
  screenshot_ok?: string[];
}

const strArr = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim()) : []);

/** Configuração válida ou null (sem grupos não há o que pedir). */
export function parseReadDocumentsSettings(raw: unknown): ReadDocumentsSettings | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  const groups = (Array.isArray(o.groups) ? o.groups : [])
    // deno-lint-ignore no-explicit-any
    .map((g: any): DocGroup => {
      const field = typeof g?.when?.field === "string" ? g.when.field.trim() : "";
      const values = strArr(g?.when?.in);
      const group: DocGroup = { label: typeof g?.label === "string" ? g.label.trim() : "", any_of: strArr(g?.any_of) };
      if (field && values.length) group.when = { field, in: values };
      return group;
    })
    .filter((g) => g.label && g.any_of.length);
  if (!groups.length) return null;
  const summary = typeof o.complete_summary === "string" ? o.complete_summary.trim() : "";
  return {
    model: typeof o.model === "string" && o.model.trim() ? o.model.trim() : undefined,
    groups,
    single_side_ok: strArr(o.single_side_ok),
    review_all: o.review_all === true,
    screenshot_ok: strArr(o.screenshot_ok),
    ...(summary ? { complete_summary: summary.slice(0, 500) } : {}),
  };
}

const norm = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

/**
 * Grupos que valem para este caso. Grupo com condição só entra quando o campo tem um dos valores;
 * campo vazio ou desconhecido não pede o grupo (melhor a equipe pedir do que o agente pedir errado).
 */
export function activeGroups(groups: DocGroup[], fields: Record<string, string>): DocGroup[] {
  return groups.filter((g) => {
    if (!g.when) return true;
    const value = fields[g.when.field];
    return !!value && g.when.in.some((v) => norm(v) === norm(value));
  });
}

export const requestedCodes = (s: ReadDocumentsSettings) => [...new Set(s.groups.flatMap((g) => g.any_of))];

export interface CurrentDocState {
  code: string;
  isIncomplete: boolean;
}

/** Grupos ainda não atendidos. Um documento incompleto (só um lado) não atende, mas muda a frase. */
export function missingGroups(groups: DocGroup[], current: CurrentDocState[], typeName: (code: string) => string): string[] {
  const out: string[] = [];
  for (const g of groups) {
    const inGroup = current.filter((d) => g.any_of.includes(d.code));
    if (inGroup.some((d) => !d.isIncomplete)) continue;
    const half = inGroup.find((d) => d.isIncomplete);
    out.push(half ? `${g.label} (falta o outro lado do ${typeName(half.code)})` : g.label);
  }
  return out;
}
