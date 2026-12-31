import { describe, expect, test } from 'bun:test';
import { suggestKey } from './custom-field-key';

describe('suggestKey', () => {
  test('tira acento, espaço e maiúscula', () => {
    expect(suggestKey('Data do Fato Gerador')).toBe('data_do_fato_gerador');
    expect(suggestKey('Relação  c/ a menor!')).toBe('relacao_c_a_menor');
  });
  test('começa por letra e cabe em 40', () => {
    expect(suggestKey('2 telefone')).toBe('campo_2_telefone');
    expect(suggestKey('a'.repeat(60)).length).toBe(40);
  });
});
