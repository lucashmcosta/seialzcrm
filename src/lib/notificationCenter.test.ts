import { describe, expect, test } from 'bun:test';
import { notificationTarget, notificationTone, threadRoute } from './notificationCenter';

describe('notificationTone', () => {
  test('tarefas', () => {
    expect(notificationTone('task_assigned')).toBe('task');
    expect(notificationTone('task_due_soon')).toBe('task');
    expect(notificationTone('task_overdue')).toBe('task_late');
  });
  test('oportunidade e classificação', () => {
    expect(notificationTone('opportunity_won')).toBe('opportunity');
    expect(notificationTone('signature_completed')).toBe('document');
    expect(notificationTone('signature_failed')).toBe('alert');
    expect(notificationTone('scheduled_message_failed')).toBe('alert');
    expect(notificationTone('call_missed')).toBe('call');
    expect(notificationTone('template_rejected')).toBe('alert');
    expect(notificationTone('opportunity_assigned')).toBe('opportunity');
    // avisos de widget não são conhecidos pela central (o widget declara os seus no registry)
    expect(notificationTone('classification_certified_confirmed')).toBe('info');
  });
  test('alertas', () => {
    expect(notificationTone('whatsapp_account_alert')).toBe('alert');
    expect(notificationTone('warning')).toBe('alert');
  });
  test('conversa atribuída e desconhecido', () => {
    expect(notificationTone('thread_assigned')).toBe('conversation');
    expect(notificationTone('algo_novo')).toBe('info');
  });
});

describe('notificationTarget', () => {
  test('sem entidade não navega', () => {
    expect(notificationTarget({ entity_type: null, entity_id: null })).toBeNull();
    expect(notificationTarget({ entity_type: 'task', entity_id: null })).toBeNull();
    expect(notificationTarget({ entity_type: 'desconhecido', entity_id: 'x' })).toBeNull();
  });
  test('rotas diretas', () => {
    expect(notificationTarget({ entity_type: 'task', entity_id: 't1' })).toEqual({ kind: 'route', to: '/tasks?task=t1' });
    expect(notificationTarget({ entity_type: 'opportunity', entity_id: 'o1' })).toEqual({ kind: 'route', to: '/opportunities/o1' });
    expect(notificationTarget({ entity_type: 'client_portal_chat', entity_id: 'c1' })).toEqual({ kind: 'route', to: '/inbox/portal?c=c1' });
  });
  test('conversa e mensagem resolvem na tela', () => {
    expect(notificationTarget({ entity_type: 'message_thread', entity_id: 'm1' })).toEqual({ kind: 'thread', id: 'm1' });
    expect(notificationTarget({ entity_type: 'message', entity_id: 'm2' })).toEqual({ kind: 'thread', id: 'm2' });
  });
});

describe('threadRoute', () => {
  test('atendimento vai para a Inbox, o resto para o Comercial', () => {
    expect(threadRoute('t1', 'customer_service')).toBe('/inbox?thread=t1');
    expect(threadRoute('t1', 'commercial')).toBe('/commercial?thread=t1');
    expect(threadRoute(null, null)).toBe('/commercial');
  });
});
