import { test, expect } from 'bun:test';
import { mensagemErroStatus } from '@/lib/opportunityClose';

const rls = { message: 'new row violates row-level security policy for table "opportunities"' };

test('recusa de permissão ao criar fala de criar oportunidade, não de motivos de perda', () => {
  const msg = mensagemErroStatus(rls, 'criar');
  expect(msg).toBe('Você não tem permissão para criar oportunidades. Fale com o administrador.');
  expect(msg).not.toContain('motivos de perda');
});

test('recusa de permissão ao alterar fala da oportunidade', () => {
  expect(mensagemErroStatus(rls)).toBe('Você não tem permissão para alterar esta oportunidade. Fale com o administrador.');
});

test('demais erros seguem como antes', () => {
  expect(mensagemErroStatus({ message: 'reopen_forbidden' })).toContain('Reabrir oportunidade');
  expect(mensagemErroStatus({ message: 'loss_reason_required' })).toBe('Escolha o motivo da perda.');
  expect(mensagemErroStatus({ message: 'algo inesperado' })).toBeNull();
});
