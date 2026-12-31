// Lógica pura da saída de dados (sem I/O), testável em Deno.
// Nada aqui é de uma organização: o que sai vem de organization_integrations.config_values.

export const SLUG = "data-export";

/** Dados do contato que a organização pode marcar. O id do contato sempre vai, para o outro lado ligar os registros. */
export const DADOS_CONTATO = ["nome", "cpf", "telefone", "email", "endereco"] as const;
export type DadoContato = typeof DADOS_CONTATO[number];

export const MODULOS = ["opportunities", "contacts"] as const;
export type Modulo = typeof MODULOS[number];

/** Tipos de campo que sabemos converter. Outro tipo fica de fora da tela e é recusado aqui. */
export const TIPOS_CAMPO = ["text", "textarea", "select", "date", "multiselect", "number", "boolean", "email", "phone", "url"] as const;

export type CampoConfig = { chave: string; campo_id: string; modulo: Modulo; tipo: string };
export type Config = { contato: DadoContato[]; contrato: boolean; conversa: boolean; campos: CampoConfig[] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CHAVE = /^[a-z][a-z0-9_]{0,39}$/;
const INSTANTE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/;
export const KEY_ID = /^sd_[0-9a-f]{20}$/;
export const MAX_IDS = 2000;
export const MAX_CAMPOS = 30;

/**
 * Lê e confere a configuração gravada. Qualquer coisa fora do formato invalida tudo:
 * uma configuração quebrada não pode virar "manda tudo".
 */
export function lerConfig(bruto: unknown): Config | null {
  if (!bruto || typeof bruto !== "object" || Array.isArray(bruto)) return null;
  const { contato = [], contrato = false, conversa = false, campos = [] } = bruto as Record<string, unknown>;
  if (!Array.isArray(contato) || !contato.every((c) => (DADOS_CONTATO as readonly unknown[]).includes(c))) return null;
  if (typeof contrato !== "boolean" || typeof conversa !== "boolean") return null;
  if (!Array.isArray(campos) || campos.length > MAX_CAMPOS) return null;
  const lidos: CampoConfig[] = [];
  for (const c of campos) {
    if (!c || typeof c !== "object") return null;
    const { chave, campo_id, modulo, tipo } = c as Record<string, unknown>;
    if (typeof chave !== "string" || !CHAVE.test(chave)) return null;
    if (typeof campo_id !== "string" || !UUID.test(campo_id)) return null;
    if (!(MODULOS as readonly unknown[]).includes(modulo)) return null;
    if (typeof tipo !== "string" || !(TIPOS_CAMPO as readonly string[]).includes(tipo)) return null;
    lidos.push({ chave, campo_id: campo_id.toLowerCase(), modulo: modulo as Modulo, tipo });
  }
  if (new Set(lidos.map((c) => c.chave)).size !== lidos.length) return null;
  if (new Set(lidos.map((c) => c.campo_id)).size !== lidos.length) return null;
  return { contato: [...new Set(contato as DadoContato[])], contrato, conversa, campos: lidos };
}

export type Pedido =
  | { op: "resumo"; ids: string[] }
  | { op: "ganhas"; ids: string[]; desde: string | null; somenteIds: boolean };

/** Recusa o que não conhece: um parâmetro errado não pode virar "devolve tudo". */
export function validarPedido(b: unknown): Pedido | null {
  if (!b || typeof b !== "object" || Array.isArray(b)) return null;
  const { op, ids = [], desde = null, somente_ids = false, ...resto } = b as Record<string, unknown>;
  if (Object.keys(resto).length) return null;
  if (!Array.isArray(ids) || ids.length > MAX_IDS || !ids.every((i) => typeof i === "string" && UUID.test(i))) return null;
  const unicos = [...new Set(ids.map((i: string) => i.toLowerCase()))];
  if (op === "resumo") return desde === null && somente_ids === false ? { op, ids: unicos } : null;
  if (op !== "ganhas" || typeof somente_ids !== "boolean") return null;
  if (desde !== null && (typeof desde !== "string" || !INSTANTE.test(desde) || Number.isNaN(Date.parse(desde)))) return null;
  return { op, ids: unicos, desde: desde === null ? null : new Date(desde as string).toISOString(), somenteIds: somente_ids };
}

export type Definicao = { id: string; module: string; field_type: string };

/** Primeiro campo apagado, movido de módulo ou com outro tipo. null = está tudo certo. */
export function campoAusente(campos: CampoConfig[], definicoes: Definicao[]): string | null {
  const porId = new Map(definicoes.map((d) => [d.id.toLowerCase(), d]));
  for (const c of campos) {
    const d = porId.get(c.campo_id);
    if (!d || d.module !== c.modulo || d.field_type !== c.tipo) return c.chave;
  }
  return null;
}

export type Oportunidade = { id: string; status: string | null; won_at: string | null; updated_at: string | null; created_at: string | null; contact_id: string | null };
export type Contato = {
  id: string; full_name: string | null; cpf: string | null; phone: string | null; email: string | null;
  address_zip: string | null; address_street: string | null; address_number: string | null; address_complement: string | null;
  address_neighborhood: string | null; address_city: string | null; address_state: string | null;
};
export type Valor = { record_id: string; field_definition_id: string; value: unknown };
export type Assinatura = { id: string; opportunity_id: string; status: string; sent_at?: string | null; completed_at: string | null };
export type Participante = { request_id: string; template_role: string | null; status: string; signed_at: string | null };
export type Conversa = { id: string; contact_id: string; status: string; last_message_at: string | null; created_at: string | null };

const limpo = (v: unknown): string | null => (typeof v === "string" || typeof v === "number") && String(v).trim() ? String(v).trim() : null;
const ms = (v: string | null | undefined) => (v ? Date.parse(v) : 0);

export const ganhaEm = (o: Oportunidade) => o.won_at ?? o.updated_at ?? o.created_at;
export const resumir = (o: Oportunidade) => ({ id: o.id, status: o.status, ganha_em: ganhaEm(o) });

/** Valor de campo no formato do tipo. Data sai só com o dia; lista sai como lista. */
export function converter(tipo: string, v: unknown): string | number | boolean | string[] | null {
  if (v === null || v === undefined) return null;
  if (tipo === "multiselect") {
    const lista = (Array.isArray(v) ? v : [v]).map(limpo).filter((x): x is string => x !== null);
    return lista.length ? lista : null;
  }
  if (tipo === "number") {
    const n = typeof v === "number" ? v : Number(limpo(v));
    return Number.isFinite(n) && limpo(v) !== null ? n : null;
  }
  if (tipo === "boolean") return typeof v === "boolean" ? v : v === "true" ? true : v === "false" ? false : null;
  const s = limpo(v);
  if (tipo === "date") return s && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
  return s;
}

/** Conversa aberta primeiro; depois, a de mensagem mais recente. */
export function escolherConversa(conversas: Conversa[]): string | null {
  const aberta = (c: Conversa) => (["resolved", "closed"].includes(c.status) ? 0 : 1);
  return [...conversas].sort((a, b) => aberta(b) - aberta(a) || ms(b.last_message_at ?? b.created_at) - ms(a.last_message_at ?? a.created_at))[0]?.id ?? null;
}

/**
 * Os pedidos de assinatura da venda, do mais novo para o mais antigo, com quem assinou e quando.
 * O Seialz não decide o que vale como "assinado": isso é regra de quem recebe.
 */
export function contratos(assinaturas: Assinatura[], participantes: Participante[]) {
  const de = new Map<string, Participante[]>();
  for (const p of participantes) de.set(p.request_id, [...(de.get(p.request_id) ?? []), p]);
  return [...assinaturas]
    .sort((a, b) => ms(b.completed_at ?? b.sent_at) - ms(a.completed_at ?? a.sent_at) || a.id.localeCompare(b.id))
    .map((a) => ({
      id: a.id,
      status: a.status,
      enviado_em: a.sent_at ?? null,
      concluido_em: a.completed_at,
      assinantes: (de.get(a.id) ?? [])
        .map((p) => ({ papel: p.template_role, status: p.status, assinado_em: p.signed_at }))
        .sort((x, y) => (x.papel ?? "").localeCompare(y.papel ?? "")),
    }));
}

export function montarContato(id: string | null, c: Contato | undefined, marcados: DadoContato[]) {
  const quer = new Set(marcados);
  const saida: Record<string, unknown> = { id };
  if (quer.has("nome")) saida.nome = limpo(c?.full_name) ?? "";
  if (quer.has("cpf")) saida.cpf = limpo(c?.cpf);
  if (quer.has("telefone")) saida.telefone = limpo(c?.phone);
  if (quer.has("email")) saida.email = limpo(c?.email);
  if (quer.has("endereco")) {
    saida.endereco = c && limpo(c.address_zip)
      ? {
        cep: limpo(c.address_zip), logradouro: limpo(c.address_street), numero: limpo(c.address_number), complemento: limpo(c.address_complement),
        bairro: limpo(c.address_neighborhood), cidade: limpo(c.address_city), uf: limpo(c.address_state),
      }
      : null;
  }
  return saida;
}

export function montarVenda(p: {
  config: Config; oportunidade: Oportunidade; contato: Contato | undefined;
  valoresVenda: Valor[]; valoresContato: Valor[]; assinaturas: Assinatura[]; participantes: Participante[]; conversas: Conversa[];
}) {
  const valor = (c: CampoConfig) =>
    converter(c.tipo, (c.modulo === "contacts" ? p.valoresContato : p.valoresVenda).find((v) => v.field_definition_id.toLowerCase() === c.campo_id)?.value);
  const venda: Record<string, unknown> = {
    ...resumir(p.oportunidade),
    contato: montarContato(p.oportunidade.contact_id, p.contato, p.config.contato),
    campos: Object.fromEntries(p.config.campos.map((c) => [c.chave, valor(c)])),
  };
  if (p.config.conversa) venda.conversa_id = escolherConversa(p.conversas);
  if (p.config.contrato) venda.contratos = contratos(p.assinaturas, p.participantes);
  return venda;
}

export type EntradaCampo = { chave: unknown; campo_id: unknown };
export type DefinicaoCompleta = Definicao & { name?: string | null; label?: string | null };

/**
 * Monta a configuração a partir do que a tela mandou. Módulo e tipo vêm do banco, nunca da tela,
 * e só valem campos da própria organização (as definições já chegam filtradas por ela).
 */
export function montarConfig(entrada: unknown, definicoes: DefinicaoCompleta[]): { config: Config } | { erro: string } {
  if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) return { erro: "config_invalida" };
  const { contato = [], contrato = false, conversa = false, campos = [] } = entrada as Record<string, unknown>;
  if (!Array.isArray(campos)) return { erro: "config_invalida" };
  const porId = new Map(definicoes.map((d) => [d.id.toLowerCase(), d]));
  const lidos: CampoConfig[] = [];
  for (const c of campos as EntradaCampo[]) {
    const d = typeof c?.campo_id === "string" ? porId.get(c.campo_id.toLowerCase()) : undefined;
    if (!d) return { erro: "campo_desconhecido" };
    if (!(TIPOS_CAMPO as readonly string[]).includes(d.field_type)) return { erro: "tipo_nao_suportado" };
    lidos.push({ chave: c.chave as string, campo_id: d.id.toLowerCase(), modulo: d.module as Modulo, tipo: d.field_type });
  }
  const config = lerConfig({ contato, contrato, conversa, campos: lidos });
  return config ? { config } : { erro: "config_invalida" };
}
