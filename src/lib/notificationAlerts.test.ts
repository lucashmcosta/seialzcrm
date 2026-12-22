import { describe, expect, test } from 'bun:test';
import {
  DEFAULT_ALERT_SETTINGS, claimAlert, parseAlertSettings, shouldOfferAlerts, shouldShowDesktop,
} from './notificationAlerts';
import { isCenterNotification, notificationGroup } from './notificationCenter';

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
};

describe('ajustes de aviso e som', () => {
  test('sem nada salvo ou com lixo: tudo desligado', () => {
    expect(parseAlertSettings(null)).toEqual(DEFAULT_ALERT_SETTINGS);
    expect(parseAlertSettings('{oops')).toEqual(DEFAULT_ALERT_SETTINGS);
    expect(parseAlertSettings('{"desktop":"yes","sound":1}')).toEqual(DEFAULT_ALERT_SETTINGS);
  });
  test('lê o que foi salvo', () => {
    expect(parseAlertSettings('{"desktop":true,"sound":true,"dismissed":true}')).toEqual({ desktop: true, sound: true, dismissed: true });
  });
});

describe('convite "Receber avisos mesmo em outra aba?"', () => {
  test('aparece enquanto não foi ativado nem dispensado', () => {
    expect(shouldOfferAlerts(DEFAULT_ALERT_SETTINGS, 'default')).toBe(true);
    expect(shouldOfferAlerts({ ...DEFAULT_ALERT_SETTINGS, desktop: true }, 'default')).toBe(true);
  });
  test('some depois de ativado, de "Agora não", ou se o navegador bloqueou ou não suporta', () => {
    expect(shouldOfferAlerts({ desktop: true, sound: true, dismissed: false }, 'granted')).toBe(false);
    expect(shouldOfferAlerts({ ...DEFAULT_ALERT_SETTINGS, dismissed: true }, 'default')).toBe(false);
    expect(shouldOfferAlerts(DEFAULT_ALERT_SETTINGS, 'denied')).toBe(false);
    expect(shouldOfferAlerts(DEFAULT_ALERT_SETTINGS, 'unsupported')).toBe(false);
  });
});

describe('aviso do sistema operacional', () => {
  const on = { desktop: true, sound: true, dismissed: true };
  test('só com permissão, ligado e a pessoa fora do Seialz', () => {
    expect(shouldShowDesktop(on, 'granted', false)).toBe(true);
    expect(shouldShowDesktop(on, 'granted', true)).toBe(false);
    expect(shouldShowDesktop(on, 'default', false)).toBe(false);
    expect(shouldShowDesktop({ ...on, desktop: false }, 'granted', false)).toBe(false);
  });
});

describe('várias abas abertas', () => {
  test('só a primeira aba toca o mesmo aviso', () => {
    const s = memory();
    expect(claimAlert('n1', s, 1_000)).toBe(true);
    expect(claimAlert('n1', s, 1_500)).toBe(false);
    expect(claimAlert('n2', s, 1_500)).toBe(true);
  });
  test('a reivindicação expira', () => {
    const s = memory();
    expect(claimAlert('n1', s, 0)).toBe(true);
    expect(claimAlert('n1', s, 61_000)).toBe(true);
  });
});

describe('o que alerta', () => {
  const org = 'org-a';
  test('conversa não alerta; outra organização também não', () => {
    expect(isCenterNotification({ type: 'whatsapp_message', organization_id: org }, org)).toBe(false);
    expect(isCenterNotification({ type: 'handoff', organization_id: org }, org)).toBe(false);
    expect(isCenterNotification({ type: 'opportunity_won', organization_id: 'org-b' }, org)).toBe(false);
    expect(isCenterNotification({ type: 'opportunity_won', organization_id: org }, org)).toBe(true);
  });
  test('grupos do filtro da página', () => {
    expect(notificationGroup('task_overdue')).toBe('task');
    expect(notificationGroup('task_assigned')).toBe('task');
    expect(notificationGroup('opportunity_won')).toBe('opportunity');
    expect(notificationGroup('thread_assigned')).toBe('conversation');
    expect(notificationGroup('whatsapp_account_alert')).toBe('alert');
    expect(notificationGroup('info')).toBe('other');
  });
});
