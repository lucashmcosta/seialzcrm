// Mensagem que o agente manda quando a cliente assina o contrato que ele gerou.
// O texto fica no agente, em tool_settings.send_contract.signed_message (nada fixo por organização);
// {primeiro_nome} vira o primeiro nome do contato. Sem texto configurado, nada é enviado.

export const SIGNED_NAME_TOKEN = "{primeiro_nome}";
export const SIGNED_MESSAGE_MAX = 1000;
/** Margem dentro da janela de 24 h do WhatsApp, a mesma dos agendados do agente. */
export const SIGNED_WINDOW_MS = 23 * 3600 * 1000;

export function signedMessageTemplate(toolSettings: unknown): string | null {
  const raw = (toolSettings as Record<string, any> | null)?.send_contract?.signed_message;
  if (typeof raw !== "string") return null;
  const text = raw.trim();
  return text ? text.slice(0, SIGNED_MESSAGE_MAX) : null;
}

/** Primeiro nome com a primeira letra maiúscula; vazio quando o "nome" é um telefone ou não existe. */
export function firstName(fullName: unknown): string {
  const first = String(fullName ?? "").trim().split(/\s+/)[0] ?? "";
  if (!first || /\d/.test(first)) return "";
  return first.charAt(0).toLocaleUpperCase("pt-BR") + first.slice(1).toLocaleLowerCase("pt-BR");
}

/** Troca {primeiro_nome}; sem nome, tira também a vírgula e o espaço antes dele ("Olá, {primeiro_nome}!" → "Olá!"). */
export function renderSignedMessage(template: string, fullName: unknown): string {
  const name = firstName(fullName);
  const text = name
    ? template.split(SIGNED_NAME_TOKEN).join(name)
    : template.replace(/[ \t]*,?[ \t]*\{primeiro_nome\}/g, "");
  return text.replace(/[ \t]{2,}/g, " ").trim();
}

export function insideWindow(lastInboundAt: string | null | undefined, now = Date.now()): boolean {
  if (!lastInboundAt) return false;
  const t = Date.parse(lastInboundAt);
  return Number.isFinite(t) && now - t < SIGNED_WINDOW_MS;
}

export interface SignedThanksDeps {
  toolSettings: unknown;
  /** Trava atômica (uma vez por contrato). false = já foi tentado antes. */
  claim: () => Promise<boolean>;
  contactName: () => Promise<unknown>;
  lastInboundAt: () => Promise<string | null>;
  send: (message: string) => Promise<{ ok: boolean; error?: string }>;
  /** Registra o motivo quando a mensagem não sai, para a equipe mandar se fizer sentido. */
  notSent: (why: string) => Promise<void>;
  now?: number;
}

export type SignedThanksResult = "not_configured" | "already_done" | "sent" | "outside_window" | "failed";

/** Nunca lança: a assinatura segue (Ganho e passagem para a equipe) aconteça o que acontecer aqui. */
export async function thankAfterSigned(d: SignedThanksDeps): Promise<SignedThanksResult> {
  const template = signedMessageTemplate(d.toolSettings);
  if (!template) return "not_configured";
  try {
    if (!(await d.claim())) return "already_done";
    if (!insideWindow(await d.lastInboundAt(), d.now)) {
      await d.notSent("fora da janela de 24 h do WhatsApp");
      return "outside_window";
    }
    const res = await d.send(renderSignedMessage(template, await d.contactName()));
    if (res.ok) return "sent";
    await d.notSent(res.error || "envio recusado");
    return "failed";
  } catch (e) {
    try { await d.notSent(e instanceof Error ? e.message : String(e)); } catch { /* segue */ }
    return "failed";
  }
}
