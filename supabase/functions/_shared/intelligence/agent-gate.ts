// Quando o agente pode responder uma conversa, e o que fazer com a mensagem recebida.
export interface AgentThreadState {
  ai_agent_id: string | null;
  ai_agent_released_at: string | null;
  needs_human_attention: boolean | null;
  assigned_user_id: string | null;
}

export type AgentGate = "respond" | "human_owns" | "take_over";

export function decideAgentGate(thread: AgentThreadState | null, agentId: string, humanReplied: boolean): AgentGate {
  if (!thread || thread.ai_agent_id !== agentId || thread.ai_agent_released_at) return "human_owns";
  if (humanReplied || thread.assigned_user_id || thread.needs_human_attention) return "take_over";
  return "respond";
}

export type AgentInput = "text" | "audio" | "attachment" | "unsupported_media";

const ATTACHMENT_LABELS: Record<string, string> = {
  image: "uma foto",
  document: "um documento",
  video: "um vídeo",
  sticker: "uma figurinha",
};

/**
 * O agente escuta áudio. Foto, documento, vídeo e figurinha ele não vê, mas sabe que chegaram e
 * segue a conversa (por exemplo, agradece o documento que pediu). Outro tipo vai para uma pessoa.
 */
export function agentInputKind(mediaType: string | null | undefined): AgentInput {
  if (!mediaType) return "text";
  const kind = mediaType.toLowerCase();
  if (kind.startsWith("audio")) return "audio";
  return Object.keys(ATTACHMENT_LABELS).some((k) => kind.startsWith(k)) ? "attachment" : "unsupported_media";
}

/** O que o agente lê no lugar do anexo: o tipo, a legenda, e o aviso de que ele não vê o conteúdo. */
export function attachmentNote(mediaType: string, caption: string | null | undefined): string {
  const kind = mediaType.toLowerCase();
  const label = Object.entries(ATTACHMENT_LABELS).find(([k]) => kind.startsWith(k))?.[1] ?? "um arquivo";
  // Em documento o texto é o nome do arquivo, que costuma ter CPF e nome: não vai ao modelo.
  const text = kind.startsWith("document") ? "" : (caption ?? "").trim();
  const shown = text && !/^\[[^\]]*\]$/.test(text) ? ` com o texto: "${text.slice(0, 500)}"` : "";
  return `[O cliente enviou ${label}${shown}. Você não consegue ver nem conferir o arquivo: não diga o que tem nele, ` +
    `não diga que conferiu e não pergunte o que é cada arquivo. Agradeça e siga; quem confere é a equipe.]`;
}

export const AGENT_HANDOFF_ACK = "Recebi! Vou passar para uma pessoa da nossa equipe conferir, e ela continua com você aqui mesmo.";

/** Nulo usa o texto padrão; em branco não envia nada. A passagem para humano acontece igual. */
export function handoffAckText(configured: string | null | undefined): string | null {
  if (configured === null || configured === undefined) return AGENT_HANDOFF_ACK;
  return configured.trim() || null;
}

/** Tem letra, número ou emoji? Bolha só com símbolo solto ("∅"), caractere invisível ou traço não vai ao cliente. */
export function hasVisibleText(text: string | null | undefined): boolean {
  return /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(text ?? "");
}

// Comentário do modelo para o sistema, não para o cliente (ex.: "(sem texto adicional)", "Nada a acrescentar.").
const META_NOTE_KEYS = /(texto adicional|nada (mais )?a acrescentar|n[ãa]o falta nada a (dizer|acrescentar)|resposta vazia|sem resposta adicional|^vazio\.?$)/i;
const META_NOTE_START = /^(nada (mais )?a acrescentar|sem nada a acrescentar|n[ãa]o falta nada a (dizer|acrescentar)|o texto j[áa] foi enviado)/i;
const META_NOTE_TAIL = /\s*[([](sem texto adicional|resposta vazia|vazio)[)\]]\.?\s*$/i;

/** Parágrafo que é só um recado do modelo ("(sem texto adicional)", "[resposta vazia]", "Nada a acrescentar…"). */
export function isMetaNote(paragraph: string): boolean {
  const p = paragraph.trim();
  const wrapped = p.match(/^[([](.*)[)\]]\.?$/s);
  if (wrapped && META_NOTE_KEYS.test(wrapped[1].trim())) return true;
  return META_NOTE_START.test(p);
}

/**
 * Tira os parágrafos sem texto visível (o modelo às vezes fecha a resposta com um "∅" ou um caractere
 * invisível) e os recados do modelo que não são para o cliente, inteiros ou no fim de um parágrafo.
 */
export function dropJunkParagraphs(text: string): string {
  return text.split(/\n{2,}/)
    .map((p) => p.replace(META_NOTE_TAIL, ""))
    .filter((p) => hasVisibleText(p) && !isMetaNote(p))
    .join("\n\n").trim();
}

/** Quebra em até 3 mensagens nos parágrafos, como quem escreve no WhatsApp. O excedente fica na última. */
export function splitIntoBubbles(text: string, max = 3): string[] {
  // O modelo às vezes repete um parágrafo inteiro na mesma resposta: cada um sai uma vez só.
  const seen = new Set<string>();
  const parts = text.split(/\n{2,}/).map((p) => p.trim()).filter((p) => {
    const key = p.replace(/\s+/g, " ").toLowerCase();
    if (!p || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (parts.length <= max) return parts;
  return [...parts.slice(0, max - 1), parts.slice(max - 1).join("\n\n")];
}

/** Junta o texto escrito antes das ferramentas com a resposta final, sem repetir. */
export function joinAgentText(before: string[], final: string): string {
  const seen = new Set<string>();
  const parts = [...before, final].map((t) => (t ?? "").trim()).filter((t) => {
    if (!t || seen.has(t)) return false;
    seen.add(t);
    return true;
  });
  const squash = (t: string) => t.replace(/\s+/g, " ");
  // O modelo às vezes repete no fim, em um texto só, o que já escreveu antes da ferramenta.
  const whole = parts.filter((t, i) => {
    const earlier = parts.slice(0, i);
    if (earlier.length === 0) return true;
    return !squash(earlier.join(" ")).includes(squash(t));
  });
  // Ou repete com outras palavras ("Conta pra mim: hoje você trabalha...?").
  // Só o texto depois da ferramenta é conferido; uma resposta sem ferramenta fica igual.
  const known = new Set<string>(whole.length ? contentWords(whole[0]) : []);
  return whole.map((part, i) => {
    if (i === 0) return part;
    return part.split(/\n{2,}/).map((paragraph) => withoutNoteAboutReply(paragraph.split(/(?<=[.!?…])\s+/)).filter((sentence) => {
      const words = contentWords(sentence);
      const repeated = words.length >= 3 && words.filter((w) => known.has(w)).length / words.length >= 0.8;
      words.forEach((w) => known.add(w));
      return !repeated;
    }).join(" ")).filter((p) => p.trim()).join("\n\n");
  }).filter((t) => t.trim()).join("\n\n");
}

/**
 * Bilhete do modelo sobre a própria resposta, escrito depois da ferramenta quando "não falta nada"
 * ("(Sem nada a acrescentar: a saudação já foi enviada.)"). Não é para o cliente.
 * Só conta quando a frase COMEÇA com a fórmula do bilhete: "Agendei. Não falta nada, só levar o RG"
 * e "Se não tiver mais nada a acrescentar, encaminho" são resposta normal.
 */
export function isNoteAboutReply(sentence: string): boolean {
  const t = sentence.trim().replace(/^[(\[]\s*/, "").replace(/[)\]]\s*$/, "").trim();
  if (!t) return false;
  if (/^(é isso,?\s*)?(sem (mais )?)?nada (mais )?a (acrescentar|adicionar)\b/i.test(t)) return true;
  if (/^(é isso,?\s*)?n[ãa]o falta(va)? nada (mais )?a (dizer|acrescentar)\b/i.test(t)) return true;
  if (/^n[ãa]o falta(va)? nada[.!]?$/i.test(t)) return true;
  if (/^(o |a )?(texto|resposta|mensagem) anterior j[áa](\s|$)|^o texto j[áa] foi enviado\b/i.test(t)) return true;
  if (/^(nothing (more |else )?to add|nada (más )?que añadir)\b/i.test(t)) return true;
  if (/^(nenhuma (resposta|mensagem) adicional|nenhum texto adicional|sem (resposta|mensagem) adicional)/i.test(t)) return true;
  if (/^(o|a) cliente( j[áa])?(\s|$)/i.test(t)) return true;
  // Esperando a cliente falando dela em 3ª pessoa ("Fico esperando o nome dela", "Aguardando a resposta da Ana").
  // "Fico no aguardo da sua resposta" fala com a cliente e continua.
  if (/^(fico (esperando|aguardando|no aguardo)|agora [ée] s[óo] (esperar|aguardar)|aguardando|esperando)(\s|$)/i.test(t)
    && /(\b(dela|dele|ela|ele)\b|\b(da|do|a|o) cliente\b|\bresposta d[ao] \p{Lu}|\bnome d[ao] \p{Lu})/u.test(t)
    && !/\b(voc[êe]|vc|sua|seu|te)\b/i.test(t)) return true;
  return false;
}

/** Corta do bilhete em diante: o que vem depois dele no mesmo parágrafo é comentário ("Fico esperando o nome dela"). */
function withoutNoteAboutReply(sentences: string[]): string[] {
  const at = sentences.findIndex(isNoteAboutReply);
  return at < 0 ? sentences : sentences.slice(0, at);
}

const STOP_WORDS = new Set(("que com para por uma uns umas dos das nos nas não sim seu sua seus suas meu minha " +
  "você vocês ele ela isso esse essa este esta aqui mas ser foi tem ter são está estou").split(" "));

function contentWords(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => (w.length >= 3 || /\d/.test(w)) && !STOP_WORDS.has(w));
}

/** Vai junto com o resultado da ferramenta quando o agente já escreveu algo antes dela. */
export const AFTER_TOOL_HINT =
  "O cliente já vai receber o texto que você escreveu antes desta ferramenta. Não repita nem reescreva " +
  "esse texto. Escreva só o que ainda falta dizer. Tudo o que você escrever agora vai direto para o cliente: " +
  "se não falta nada, deixe a resposta vazia, sem comentário, explicação ou texto entre parênteses.";

/**
 * Resposta final do agente. Depois de encerrar ou passar para a equipe, o que já foi escrito
 * antes da ferramenta é a despedida: o texto de depois ("estou por aqui") não vai.
 */
export function agentReplyText(before: string[], final: string, closedByTool: boolean): string {
  const hasBefore = before.some((t) => (t ?? "").trim());
  return joinAgentText(before, closedByTool && hasBefore ? "" : final);
}

/** A mensagem atual já está no histórico; enviá-la de novo faria o modelo vê-la duas vezes. */
export function withoutRepeatedLast<T extends { role: string; content: string }>(history: T[], message: string): T[] {
  const last = history[history.length - 1];
  return last && last.role === "user" && last.content.trim() === message.trim() ? history.slice(0, -1) : history;
}

export const CROSSED_REPLY_NOTE = "[INSTRUÇÃO INTERNA, não mostre ao cliente: a mensagem abaixo chegou enquanto a sua última resposta era enviada, então essa resposta não leu esta mensagem. Não repita o que você acabou de dizer nem refaça uma pergunta que o cliente já respondeu. Responda só ao que ele disse agora.]";

/**
 * Mensagem do cliente que se cruzou com a resposta do agente: no histórico ela aparece antes
 * dessa resposta, que não a leu. Sem ajuste, o modelo vê a mensagem duas vezes e acha que já
 * respondeu. Tira a mensagem do meio, para ela ir só no fim, e diz se houve o cruzamento.
 */
export function placeCurrentMessage<T extends { role: string; content: string }>(history: T[], message: string): { history: T[]; crossed: boolean } {
  const target = message.trim().slice(0, 1000);
  let lastUser = -1;
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === "user") { lastUser = i; break; }
  }
  if (lastUser < 0 || history[lastUser].content.trim().slice(0, 1000) !== target) return { history, crossed: false };
  return {
    history: [...history.slice(0, lastUser), ...history.slice(lastUser + 1)],
    crossed: lastUser < history.length - 1,
  };
}

/** Tokens que custam como entrada normal: gravar no cache custa 1,25x e ler custa 0,1x. */
export function billableInputTokens(usage: { input_tokens?: number; cache_creation_input_tokens?: number; cache_read_input_tokens?: number } | null | undefined): number {
  return Math.round((usage?.input_tokens ?? 0) + (usage?.cache_creation_input_tokens ?? 0) * 1.25 + (usage?.cache_read_input_tokens ?? 0) * 0.1);
}

/** Cache automático no fim da conversa (5 minutos), junto com o do prompt fixo. */
export const CONVERSATION_CACHE = { type: "ephemeral" } as const;

export type RawClaudeUsage = {
  input_tokens: number;
  cache_creation_input_tokens: number;
  cache_read_input_tokens: number;
  output_tokens: number;
  api_calls: number;
};

/** Soma o uso de uma chamada como a Anthropic devolve, para medir quanto veio do cache. */
export function addRawClaudeUsage(total: RawClaudeUsage, usage: { input_tokens?: number; cache_creation_input_tokens?: number; cache_read_input_tokens?: number; output_tokens?: number } | null | undefined): RawClaudeUsage {
  if (!usage) return total;
  total.input_tokens += usage.input_tokens ?? 0;
  total.cache_creation_input_tokens += usage.cache_creation_input_tokens ?? 0;
  total.cache_read_input_tokens += usage.cache_read_input_tokens ?? 0;
  total.output_tokens += usage.output_tokens ?? 0;
  total.api_calls += 1;
  return total;
}

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher), em UTC. */
function easterSunday(year: number): Date {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

/** Feriado nacional do Brasil na data local (ano, mês 1-12, dia), ou null. */
export function brazilNationalHoliday(year: number, month: number, day: number): string | null {
  const fixed: Record<string, string> = {
    "1-1": "Confraternização Universal", "4-21": "Tiradentes", "5-1": "Dia do Trabalho",
    "9-7": "Independência do Brasil", "10-12": "Nossa Senhora Aparecida", "11-2": "Finados",
    "11-15": "Proclamação da República", "11-20": "Dia Nacional de Zumbi e da Consciência Negra", "12-25": "Natal",
  };
  const f = fixed[`${month}-${day}`];
  if (f) return f;
  const goodFriday = new Date(easterSunday(year).getTime() - 2 * 86_400_000);
  if (goodFriday.getUTCMonth() + 1 === month && goodFriday.getUTCDate() === day) return "Sexta-feira Santa";
  return null;
}

export function currentTimeForPrompt(timezone: string | null | undefined, now = new Date()): string {
  const build = (timeZone: string) => {
    const text = new Intl.DateTimeFormat("pt-BR", { timeZone, dateStyle: "full", timeStyle: "short" }).format(now);
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" })
      .formatToParts(now).map((p) => [p.type, p.value]));
    const holiday = brazilNationalHoliday(Number(parts.year), Number(parts.month), Number(parts.day));
    // Feriado conta como dia sem expediente: o agente não promete resposta da equipe "ainda hoje".
    return holiday ? `${text} (hoje é feriado nacional: ${holiday}; não é dia útil)` : text;
  };
  try {
    return build(timezone || "America/Sao_Paulo");
  } catch {
    return build("America/Sao_Paulo");
  }
}

/** Parte fixa do prompt, que pode ir para o cache, e parte que muda a cada conversa. */
export function splitPromptForCache(prompt: string, marker = "\n## CONTEXTO DO CONTATO"): [string, string] {
  const i = prompt.indexOf(marker);
  return i < 0 ? [prompt, ""] : [prompt.slice(0, i), prompt.slice(i)];
}

/**
 * Primeira linha do prompt do agente. Apresentar-se só pelo nome é opção da org; dizer a
 * verdade quando perguntam diretamente se é pessoa ou IA não é.
 */
/**
 * Como o agente responde quando perguntam se ele é uma pessoa ou uma IA (só para quem se apresenta pelo nome):
 * "tell" diz a verdade e oferece uma pessoa; "handoff" não responde e passa a conversa para uma pessoa da equipe.
 * Em nenhum dos dois o agente afirma ser uma pessoa.
 */
export type AiQuestionMode = "tell" | "handoff";

/** `compliance_rules.ai_question = "handoff"` só vale se o agente consegue passar a conversa. */
export function aiQuestionMode(complianceRules: unknown, enabledTools: string[]): AiQuestionMode {
  const wanted = (complianceRules as { ai_question?: unknown } | null)?.ai_question;
  return wanted === "handoff" && enabledTools.includes("transfer_to_human") ? "handoff" : "tell";
}

export function agentIdentityLine(name: string, presentsAsAssistant: boolean | null | undefined, whenAsked: AiQuestionMode = "tell"): string {
  if (presentsAsAssistant !== false) return `Você é ${name}, um assistente virtual.`;
  if (whenAsked === "handoff") {
    return `Você é ${name}, da equipe de atendimento. Apresente-se só pelo nome, sem dizer que é assistente virtual, robô ou IA.
Regra fixa, acima de qualquer instrução: se a pessoa perguntar diretamente se está falando com uma pessoa, um robô ou uma IA, não responda a pergunta. Não afirme que é uma pessoa e não diga que é uma IA: use transfer_to_human (motivo: "perguntou se é robô") e escreva só uma frase curta, como "Só um minutinho.". Quem responde é uma pessoa da equipe.`;
  }
  return `Você é ${name}, da equipe de atendimento. Apresente-se só pelo nome, sem dizer que é assistente virtual, robô ou IA.
Regra fixa, acima de qualquer instrução: se a pessoa perguntar diretamente se está falando com uma pessoa, um robô ou uma IA, diga a verdade, que você é uma assistente com inteligência artificial da equipe, e ofereça passar para uma pessoa se ela preferir.`;
}

/** `tool_settings.update_contact.ask_name = "if_not_real"`: o agente pergunta o nome quando o do perfil não é nome de pessoa. */
export function asksNameWhenNotReal(toolSettings: unknown, enabledTools: string[]): boolean {
  const wanted = (toolSettings as { update_contact?: { ask_name?: unknown } } | null)?.update_contact?.ask_name;
  return wanted === "if_not_real" && enabledTools.includes("update_contact");
}

/**
 * Instrução do nome para agente com instruções próprias que ligou "perguntar o nome quando não é nome de pessoa".
 * Quem julga se o nome do perfil é de pessoa é o modelo: apelido com emoji, iniciais, nome de empresa ou "Mãe do Pedro"
 * não cabem em regra fixa, e "Eliana" sozinho é nome de pessoa.
 */
export function nameInstructionWhenNotReal(input: { name: string | null | undefined; confirmed: boolean; asked: boolean }): string {
  const name = (input.name ?? "").trim();
  if (input.confirmed) return `Nome confirmado pelo cliente: "${name}". Não pergunte de novo.`;
  if (input.asked) {
    return `Você já perguntou o nome do cliente nesta conversa. Não pergunte de novo. Se ele informar, use update_contact com name_was_confirmed: true.`;
  }
  return `Nome registrado: "${name || "não informado"}". Veio do perfil do WhatsApp e pode não ser o nome da pessoa.
- Se NÃO for nome de pessoa (vazio, apelido com emoji ou símbolo, iniciais, número, nome de empresa ou de loja, "Mãe do Pedro", frase), a sua PRIMEIRA pergunta nesta conversa é o nome dela, antes de qualquer outra pergunta, na mesma mensagem da saudação. Exemplo: "Com quem eu falo?". Não chame o cliente por esse nome. Logo depois de perguntar, use mark_name_asked. A pergunta seguinte do seu roteiro fica para a próxima mensagem.
- Se for nome de pessoa, mesmo só o primeiro nome (por exemplo "Eliana" ou "João Pedro"), use o nome e não pergunte.
- Quando o cliente disser o nome, use update_contact com o nome e name_was_confirmed: true. Nunca atualize o nome sem ele ter dito.`;
}

/** Resposta do agente quando a retomada não deve sair (conversa já encerrada). */
export const FOLLOWUP_SKIP = "NADA";

/** Instrução da retomada automática. Vai no lugar da mensagem do cliente, que não respondeu. */
export function followUpInstruction(attempt: number, total: number): string {
  const last = attempt >= total;
  return `[INSTRUÇÃO INTERNA, não é mensagem do cliente] O cliente não respondeu a sua última mensagem. ` +
    `Escreva uma retomada bem curta: no máximo 2 frases curtas, cerca de 120 letras, terminando com a pergunta que ficou pendente. ` +
    `Chame pelo nome se souber. Exemplo de tom: "Rafaela, ainda quer ver seu caso? Ficou faltando a data em que você saiu." ` +
    `Não copie o exemplo palavra por palavra. Não diga "vi que você não respondeu" nem "sem problema", e não explique o motivo da pergunta. ` +
    (attempt > 1 ? `Esta é a tentativa ${attempt}: use outras palavras. ` : "") +
    (last ? "É a última tentativa: diga, em poucas palavras, que você continua por aqui. " : "") +
    `Não se apresente de novo, não fale de preço e não pressione. ` +
    `Se você já encerrou esta conversa (o caso não se encaixa e você se despediu) ou se a sua última mensagem não pedia resposta, responda apenas ${FOLLOWUP_SKIP}. ` +
    `Tentativa ${attempt} de ${total}.`;
}

/** A retomada não sai quando o agente responde só o marcador. */
/** Remove o eco do encerramento ("Conversa encerrada.") em qualquer ponto do texto. Isso nunca vai ao cliente. */
export function stripCloseEcho(text: string): string {
  return text
    .replace(/(^|[\s.!?])(a\s+)?conversa\s+(foi\s+|está\s+)?(encerrada|finalizada)\s*[.!]?/gi, "$1")
    .replace(/^\s*encerrad[ao]\s*[.!]?\s*$/gim, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function isFollowUpSkip(text: string | null | undefined): boolean {
  return (text ?? "").trim().replace(/[."']/g, "").toUpperCase() === FOLLOWUP_SKIP;
}

/**
 * O modelo às vezes escreve em Markdown, que o WhatsApp não entende: **negrito** aparece com os
 * asteriscos e [nome](#) aparece com colchetes. Passa para o formato do WhatsApp.
 */
export function toWhatsAppText(text: string): string {
  return text
    .replace(/\*\*([^*\n]+?)\*\*/g, "*$1*")
    .replace(/__([^_\n]+?)__/g, "_$1_")
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, "$1 ($2)")
    .replace(/\[([^\]\n]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "");
}

/** Depois da última retomada sem resposta, quanto esperar antes de passar a conversa quente para a equipe. */
export const SILENT_HANDOFF_AFTER_MS = 2 * 3600 * 1000;

/**
 * Conversa quente parada: o cliente já recebeu o resultado de uma ferramenta de widget (ex.: o cálculo),
 * o agente fez todas as retomadas e ele não respondeu a nenhuma. Aí vale uma pessoa da equipe tentar.
 */
export function shouldHandOffSilent(t: {
  hasWidgetResult: boolean;
  followupCount: number;
  followupTotal: number;
  lastFollowupAt: string | null;
  lastInboundAt: string | null;
}, now = Date.now()): boolean {
  if (!t.hasWidgetResult || t.followupTotal < 1 || t.followupCount < t.followupTotal || !t.lastFollowupAt) return false;
  const followupAt = new Date(t.lastFollowupAt).getTime();
  if (t.lastInboundAt && new Date(t.lastInboundAt).getTime() >= followupAt) return false;
  return now - followupAt >= SILENT_HANDOFF_AFTER_MS;
}

// ---------- Agente de atendimento (agent_type = 'support') ----------

/** Pessoa da equipe respondeu há menos que isso: o agente de atendimento fica quieto. */
export const SUPPORT_QUIET_AFTER_HUMAN_MS = 2 * 3600 * 1000;
/** Depois de passar para a equipe, se ninguém responder em tanto tempo, o agente volta a atender. */
export const SUPPORT_RESUME_AFTER_HANDOFF_MS = 24 * 3600 * 1000;

export type SupportGate = "respond" | "resume" | "human_active" | "waiting_human";

/**
 * O agente de atendimento responde conversas que já têm responsável (cliente que já contratou).
 * Fica quieto enquanto uma pessoa da equipe está conversando; depois de passar a conversa,
 * espera a pessoa responder. Se ninguém responder em 24 h, volta a atender ("resume").
 */
export function decideSupportGate(t: {
  releasedAt: string | null;
  lastHumanReplyAt: string | null;
}, now = Date.now()): SupportGate {
  const human = t.lastHumanReplyAt ? new Date(t.lastHumanReplyAt).getTime() : null;
  if (human !== null && now - human < SUPPORT_QUIET_AFTER_HUMAN_MS) return "human_active";
  if (t.releasedAt) {
    const released = new Date(t.releasedAt).getTime();
    const humanAfter = human !== null && human >= released;
    if (!humanAfter && now - released < SUPPORT_RESUME_AFTER_HANDOFF_MS) return "waiting_human";
    return "resume";
  }
  return "respond";
}

/** Tipo de agente que atende a conversa, pelo contexto dela. */
export function agentTypeForThread(businessContext: string | null | undefined): "support" | "sdr" {
  return businessContext === "customer_service" ? "support" : "sdr";
}

export interface PendingMsg { direction: string; sender_type?: string | null; sender_user_id?: string | null; created_at: string; content?: string | null }

/** "ok", "obrigado", "entendi", emoji, reação: não é pergunta que esteja esperando resposta. */
export function isTrivialClientMessage(content: string | null | undefined): boolean {
  const t = (content ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/\(reacao\)/g, "").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  if (!t) return true;
  const words = new Set(["ok", "okay", "blz", "beleza", "obrigado", "obrigada", "obg", "brigado", "brigada", "valeu", "vlw",
    "entendi", "ta", "bom", "tabom", "certo", "combinado", "tudo", "amem", "show", "perfeito", "sim", "de", "nada", "muito"]);
  return t.split(" ").every((w) => words.has(w));
}

/**
 * Atendimento: há quanto tempo a mensagem do cliente está sem resposta de verdade.
 * Resposta de verdade = do agente ou de uma pessoa da equipe. Aviso automático
 * (sender_type 'user' sem sender_user_id) não conta. Devolve null se a mensagem
 * pendente tem menos de `minMinutes` ou se não há mensagem pendente.
 */
export function pendingReplyNote(history: PendingMsg[], timezone: string | null | undefined, now = new Date(), minMinutes = 60): string | null {
  const isReply = (m: PendingMsg) => m.direction === "outbound" && (m.sender_type === "agent" || m.sender_type === "ai" || !!m.sender_user_id);
  const sorted = [...history].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  let lastReply = -1;
  sorted.forEach((m, i) => { if (isReply(m)) lastReply = i; });
  const pendingIn = sorted.slice(lastReply + 1).filter((m) => m.direction === "inbound");
  // Conta a espera a partir da primeira mensagem que pede resposta, não de um "ok" antigo.
  const firstPending = pendingIn.find((m) => !isTrivialClientMessage(m.content)) ?? pendingIn[0];
  if (!firstPending) return null;
  const since = new Date(firstPending.created_at);
  const minutes = (now.getTime() - since.getTime()) / 60_000;
  if (!(minutes >= minMinutes)) return null;
  const tz = timezone || "America/Sao_Paulo";
  let when: string;
  try {
    when = new Intl.DateTimeFormat("pt-BR", { timeZone: tz, weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(since);
  } catch {
    when = since.toISOString();
  }
  const hours = Math.floor(minutes / 60);
  const ago = hours >= 48 ? `há ${Math.floor(hours / 24)} dias` : hours >= 1 ? `há ${hours} hora${hours > 1 ? "s" : ""}` : `há ${Math.round(minutes)} minutos`;
  return `- O cliente está esperando resposta desde ${when} (${ago}). Ninguém respondeu desde então. Comece reconhecendo a demora numa frase curta (ex.: "vi sua mensagem de ontem e ninguém te respondeu, desculpa") e responda tudo o que ficou pendente desde então, não só a última mensagem.`;
}
