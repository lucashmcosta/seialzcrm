/**
 * Aviso no navegador e som da central de notificações.
 * Vale por computador (localStorage): a permissão do navegador também é por computador.
 * Só funciona com o Seialz aberto em alguma aba; o push do app (push_delivery_jobs) é outro caminho e não muda.
 */

export interface AlertSettings {
  /** Mostrar o aviso do sistema operacional quando a aba não está em foco. */
  desktop: boolean;
  /** Tocar o som curto a cada aviso novo. */
  sound: boolean;
  /** A pessoa respondeu "Agora não" ao convite da prévia. */
  dismissed: boolean;
}

export const ALERT_SETTINGS_KEY = 'notifications.alerts.v1';
export const DEFAULT_ALERT_SETTINGS: AlertSettings = { desktop: false, sound: false, dismissed: false };

export function parseAlertSettings(raw: string | null): AlertSettings {
  if (!raw) return { ...DEFAULT_ALERT_SETTINGS };
  try {
    const v = JSON.parse(raw) as Partial<AlertSettings>;
    return {
      desktop: v.desktop === true,
      sound: v.sound === true,
      dismissed: v.dismissed === true,
    };
  } catch {
    return { ...DEFAULT_ALERT_SETTINGS };
  }
}

export function readAlertSettings(): AlertSettings {
  try {
    return parseAlertSettings(window.localStorage.getItem(ALERT_SETTINGS_KEY));
  } catch {
    return { ...DEFAULT_ALERT_SETTINGS };
  }
}

const listeners = new Set<() => void>();

export function writeAlertSettings(next: AlertSettings): void {
  try {
    window.localStorage.setItem(ALERT_SETTINGS_KEY, JSON.stringify(next));
  } catch {
    /* sem localStorage: vale só nesta aba */
  }
  listeners.forEach((fn) => fn());
}

export function subscribeAlertSettings(fn: () => void): () => void {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => { if (e.key === ALERT_SETTINGS_KEY) fn(); };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}

export type DesktopPermission = NotificationPermission | 'unsupported';

export function desktopPermission(): DesktopPermission {
  return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported';
}

/** O convite "Receber avisos mesmo em outra aba?" aparece na prévia? */
export function shouldOfferAlerts(s: AlertSettings, permission: DesktopPermission): boolean {
  if (s.dismissed || permission === 'unsupported' || permission === 'denied') return false;
  return !(s.desktop && permission === 'granted');
}

/** Aviso do sistema operacional só quando a pessoa não está olhando o Seialz; com a aba na frente, a prévia e o som bastam. */
export function shouldShowDesktop(s: AlertSettings, permission: DesktopPermission, pageVisible: boolean): boolean {
  return s.desktop && permission === 'granted' && !pageVisible;
}

/**
 * Várias abas abertas recebem o mesmo aviso. Só a primeira que reivindicar toca o som e mostra o aviso.
 * Reivindicação pelo localStorage; a chave expira sozinha (o valor guarda o horário).
 */
export function claimAlert(id: string, storage: Pick<Storage, 'getItem' | 'setItem'>, now = Date.now()): boolean {
  const key = `notifications.alerted.${id}`;
  try {
    const prev = storage.getItem(key);
    if (prev && now - Number(prev) < 60_000) return false;
    storage.setItem(key, String(now));
    return true;
  } catch {
    return true;
  }
}

let audioCtx: AudioContext | null = null;

function context(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  return audioCtx;
}

/** O navegador só libera som depois de um clique na página. Chamar num clique (ex.: "Ativar"). */
export function unlockAudio(): void {
  const ctx = context();
  if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
}

/** "Plim" curto de duas notas, gerado na hora (sem arquivo). Diferente do toque de ligação. */
export function playChime(): void {
  const ctx = context();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => undefined);
    if (ctx.state === 'suspended') return;
  }
  const start = ctx.currentTime;
  [[880, 0], [1318.5, 0.11]].forEach(([freq, offset]) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start + offset);
    gain.gain.exponentialRampToValueAtTime(0.18, start + offset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.35);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start + offset);
    osc.stop(start + offset + 0.4);
  });
}
