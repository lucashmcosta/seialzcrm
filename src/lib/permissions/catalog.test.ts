// @ts-nocheck — executado com bun test
import { describe, expect, it } from 'bun:test';
import { ADMIN_ITEMS, DATA_OBJECTS, TEMPLATES, TOOLS, normalize, visibleFor, withDefaults } from './catalog';
import { fromLegacy } from './convert';

const tpl = (k: string) => TEMPLATES.find((t) => t.key === k)!.perms;

describe('permissões do módulo de classificação', () => {
  it('perfil salvo antes do módulo abre sem quebrar e sem acesso', () => {
    const antigo = fromLegacy({}, true);
    delete antigo.dados.classificacoes;
    delete antigo.ferramentas.classificar;
    delete antigo.administracao.publicar_calibracao;
    const p = normalize(antigo);
    expect(p.dados.classificacoes).toEqual({ ver: 'nenhum' });
    expect(p.ferramentas.classificar).toBe(false);
    expect(p.administracao.publicar_calibracao).toBe(false);
    expect(withDefaults(antigo).dados.contatos).toEqual(antigo.dados.contatos);
  });

  it('itens do módulo só aparecem com o módulo ligado', () => {
    const off = visibleFor(new Set());
    const on = visibleFor(new Set(['process_classification']));
    expect(DATA_OBJECTS.filter(off).map((o) => o.key)).not.toContain('classificacoes');
    expect(DATA_OBJECTS.filter(on).map((o) => o.key)).toContain('classificacoes');
    expect(TOOLS.filter(off).map((t) => t.key)).not.toContain('classificar');
    expect(ADMIN_ITEMS.filter(on).map((a) => a.key)).toContain('ver_numeros_classificacao');
  });

  it('modelos: vendedor classifica; não acessa o relatório, não libera correção nem vê números', () => {
    const v = tpl('vendedor');
    expect(v.ferramentas.classificar).toBe(true);
    expect(v.ferramentas.liberar_correcao).toBe(false);
    expect(v.dados.classificacoes.ver).toBe('nenhum');
    expect(v.administracao.ver_numeros_classificacao).toBe(false);
  });

  it('modelos: gestor vê todas e libera correção, sem números nem calibração', () => {
    const g = tpl('gestor');
    expect(g.dados.classificacoes.ver).toBe('todos');
    expect(g.ferramentas.liberar_correcao).toBe(true);
    expect(g.administracao.ver_numeros_classificacao).toBe(false);
    expect(g.administracao.calibrar_classificacao).toBe(false);
  });

  it('nenhum modelo certifica (atribuído ao Jurídico no rollout)', () => {
    for (const t of TEMPLATES) expect(t.perms.ferramentas.certificar_classificacao).toBe(false);
  });

  it('modelos de atendimento não classificam', () => {
    for (const k of ['atendente', 'supervisor']) {
      expect(tpl(k).ferramentas.classificar).toBe(false);
      expect(tpl(k).dados.classificacoes.ver).toBe('nenhum');
    }
  });
});

describe('reabrir oportunidade ganha ou perdida', () => {
  it('só o gestor comercial reabre entre os modelos', () => {
    const reabrem = TEMPLATES.filter((t) => t.perms.ferramentas.reabrir_oportunidade).map((t) => t.key);
    expect(reabrem).toEqual(['gestor']);
  });

  it('perfil salvo antes da permissão abre sem ela', () => {
    const antigo = fromLegacy({ can_edit_opportunities: true }, true);
    delete antigo.ferramentas.reabrir_oportunidade;
    expect(normalize(antigo).ferramentas.reabrir_oportunidade).toBe(false);
  });

  it('aparece para todas as orgs (não depende de módulo)', () => {
    expect(TOOLS.filter(visibleFor(new Set())).map((t) => t.key)).toContain('reabrir_oportunidade');
  });
});

describe('corrigir motivo de perda', () => {
  it('só o gestor comercial corrige entre os modelos', () => {
    const corrigem = TEMPLATES.filter((t) => t.perms.ferramentas.corrigir_motivo_perda).map((t) => t.key);
    expect(corrigem).toEqual(['gestor']);
  });

  it('perfil salvo antes da permissão abre sem ela', () => {
    const antigo = fromLegacy({ can_edit_opportunities: true }, true);
    delete antigo.ferramentas.corrigir_motivo_perda;
    expect(normalize(antigo).ferramentas.corrigir_motivo_perda).toBe(false);
  });

  it('aparece para todas as orgs (não depende de módulo)', () => {
    expect(TOOLS.filter(visibleFor(new Set())).map((t) => t.key)).toContain('corrigir_motivo_perda');
  });
});

describe('acompanhar notificações', () => {
  it('líder, gestor e supervisor acompanham entre os modelos', () => {
    const acompanham = TEMPLATES.filter((t) => t.perms.ferramentas.acompanhar_notificacoes).map((t) => t.key);
    expect(acompanham).toEqual(['lider', 'gestor', 'supervisor']);
  });

  it('perfil salvo antes da permissão abre sem ela', () => {
    const antigo = fromLegacy({ can_edit_opportunities: true }, true);
    delete antigo.ferramentas.acompanhar_notificacoes;
    expect(normalize(antigo).ferramentas.acompanhar_notificacoes).toBe(false);
  });

  it('aparece para todas as orgs (não depende de módulo)', () => {
    expect(TOOLS.filter(visibleFor(new Set())).map((t) => t.key)).toContain('acompanhar_notificacoes');
  });
});
