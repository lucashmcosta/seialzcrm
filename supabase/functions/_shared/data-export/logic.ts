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
export type Config = {
  contato: DadoContato[]; contrato: boolean; conversa: boolean; campos: CampoConfig[];
  /** Documentos da cliente e da venda: tipo, data, a conferir. Nunca o arquivo, o nome do arquivo ou o número. */
  documentos: boolean;
  /** Com quem está a conversa, cobranças de documento, se a cliente está esperando. */
  situacao_conversa: boolean;
  /** Motivo da passagem para a equipe em texto livre. Pode ter detalhe do caso: desligado por padrão. */
  motivo_texto: boolean;
};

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
  const { contato = [], contrato = false, conversa = false, campos = [], documentos = false, situacao_conversa = false, motivo_texto = false } = bruto as Record<string, unknown>;
  if (!Array.isArray(contato) || !contato.every((c) => (DADOS_CONTATO as readonly unknown[]).includes(c))) return null;
  if ([contrato, conversa, documentos, situacao_conversa, motivo_texto].some((b) => typeof b !== "boolean")) return null;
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
  return {
    contato: [...new Set(contato as DadoContato[])], contrato: contrato as boolean, conversa: conversa as boolean, campos: lidos,
    documentos: documentos as boolean, situacao_conversa: situacao_conversa as boolean,
    motivo_texto: (situacao_conversa as boolean) && (motivo_texto as boolean),
  };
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
export type Conversa = {
  id: string; contact_id: string; status: string; last_message_at: string | null; created_at: string | null;
  last_message_direction?: string | null; last_inbound_at?: string | null;
  ai_agent_id?: string | null; ai_agent_released_at?: string | null; ai_agent_release_reason?: string | null;
  ai_doc_reminder_state?: { done?: unknown; last_at?: unknown; scope?: unknown } | null;
};
export type Documento = {
  id: string; entity_type: string; entity_id: string; document_type_id: string | null; created_at: string;
  needs_review: boolean | null; reviewed_at: string | null; is_incomplete: boolean | null;
};
export type TipoDocumento = { id: string; code: string; name: string };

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
export function conversaPrincipal(conversas: Conversa[]): Conversa | null {
  const aberta = (c: Conversa) => (["resolved", "closed"].includes(c.status) ? 0 : 1);
  return [...conversas].sort((a, b) => aberta(b) - aberta(a) || ms(b.last_message_at ?? b.created_at) - ms(a.last_message_at ?? a.created_at))[0] ?? null;
}
export const escolherConversa = (conversas: Conversa[]): string | null => conversaPrincipal(conversas)?.id ?? null;

/** Motivo da passagem com nome de código (contract_signed, documents_complete…). O resto é texto livre. */
const MOTIVO_CODIGO = /^[a-z][a-z_]{2,40}$/;

/**
 * Situação da conversa, sem conteúdo de mensagem. "Esperando" = a última mensagem é da cliente.
 * Cobranças de documento: passos feitos desde a última mensagem dela, do total configurado no agente.
 */
export function situacaoConversa(c: Conversa | null, opcoes: { motivoTexto: boolean; totalLembretes: number | null }) {
  if (!c) return null;
  const comAgente = !!c.ai_agent_id && !c.ai_agent_released_at;
  const motivo = c.ai_agent_release_reason?.trim() || null;
  const codigo = motivo && MOTIVO_CODIGO.test(motivo) ? motivo : motivo ? "texto" : null;
  const estado = c.ai_doc_reminder_state;
  const cobrancaDeDocumento = !!estado && (estado.scope === undefined || estado.scope === "documents");
  const feitos = cobrancaDeDocumento && Array.isArray(estado!.done) ? estado!.done.length : 0;
  const deCliente = c.last_message_direction === "inbound";
  return {
    status: c.status,
    com: comAgente ? "agente" : "equipe",
    passou_para_equipe_em: comAgente ? null : c.ai_agent_released_at ?? null,
    motivo: comAgente ? null : codigo,
    ...(opcoes.motivoTexto ? { motivo_texto: comAgente || codigo !== "texto" ? null : motivo!.slice(0, 500) } : {}),
    ultima_mensagem_de: c.last_message_direction ? (deCliente ? "cliente" : "empresa") : null,
    ultima_mensagem_em: c.last_message_at,
    esperando_desde: deCliente ? c.last_inbound_at ?? c.last_message_at : null,
    lembretes_documento: cobrancaDeDocumento
      ? { feitos, total: opcoes.totalLembretes, ultimo_em: typeof estado!.last_at === "string" ? estado!.last_at : null }
      : null,
  };
}

/**
 * Documentos atuais da cliente (contato) e da venda, do mais novo para o mais antigo, e o que ainda falta
 * pela mesma regra com que o agente cobra (grupos de tool_settings.read_documents). Sem agente configurado, faltando = null.
 */
export function montarDocumentos(p: {
  docsContato: Documento[]; docsVenda: Documento[]; tipos: Map<string, TipoDocumento>;
  faltando: (atuais: { code: string; isIncomplete: boolean }[]) => string[] | null;
}) {
  const item = (d: Documento, de: "contato" | "venda") => {
    const t = d.document_type_id ? p.tipos.get(d.document_type_id) : undefined;
    return {
      tipo: t?.code ?? null, nome: t?.name ?? "Sem tipo", de, recebido_em: d.created_at,
      a_conferir: !!d.needs_review && !d.reviewed_at, conferido_em: d.reviewed_at, so_um_lado: !!d.is_incomplete,
    };
  };
  const itens = [...p.docsContato.map((d) => item(d, "contato")), ...p.docsVenda.map((d) => item(d, "venda"))]
    .sort((a, b) => ms(b.recebido_em) - ms(a.recebido_em));
  const atuais = p.docsContato.flatMap((d) => {
    const t = d.document_type_id ? p.tipos.get(d.document_type_id) : undefined;
    return t ? [{ code: t.code, isIncomplete: !!d.is_incomplete }] : [];
  });
  return { itens, faltando: p.faltando(atuais) };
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
  documentos?: ReturnType<typeof montarDocumentos>; totalLembretes?: number | null;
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
  if (p.config.documentos) venda.documentos = p.documentos ?? { itens: [], faltando: null };
  if (p.config.situacao_conversa) {
    venda.situacao_conversa = situacaoConversa(conversaPrincipal(p.conversas), { motivoTexto: p.config.motivo_texto, totalLembretes: p.totalLembretes ?? null });
  }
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
  const { contato = [], contrato = false, conversa = false, campos = [], documentos = false, situacao_conversa = false, motivo_texto = false } = entrada as Record<string, unknown>;
  if (!Array.isArray(campos)) return { erro: "config_invalida" };
  const porId = new Map(definicoes.map((d) => [d.id.toLowerCase(), d]));
  const lidos: CampoConfig[] = [];
  for (const c of campos as EntradaCampo[]) {
    const d = typeof c?.campo_id === "string" ? porId.get(c.campo_id.toLowerCase()) : undefined;
    if (!d) return { erro: "campo_desconhecido" };
    if (!(TIPOS_CAMPO as readonly string[]).includes(d.field_type)) return { erro: "tipo_nao_suportado" };
    lidos.push({ chave: c.chave as string, campo_id: d.id.toLowerCase(), modulo: d.module as Modulo, tipo: d.field_type });
  }
  const config = lerConfig({ contato, contrato, conversa, campos: lidos, documentos, situacao_conversa, motivo_texto });
  return config ? { config } : { erro: "config_invalida" };
}
