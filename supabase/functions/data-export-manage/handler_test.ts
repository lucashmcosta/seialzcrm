// Tudo aqui é inventado.
import { assert, assertEquals, assertMatch } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { atender, type Db } from "./handler.ts";

const id = (g: string, n: number) => `${g.repeat(8)}-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ORG = id("1", 1), OUTRA = id("2", 1), INTEGRACAO = id("3", 1);
const GESTOR = id("5", 1), VENDEDOR = id("5", 2), DE_FORA = id("5", 3);
const AGORA = new Date("2026-12-31T12:00:00Z");
type Linha = Record<string, unknown>;

function tabelas(): Record<string, Linha[]> {
  return {
    admin_integrations: [{ id: INTEGRACAO, slug: "data-export" }],
    organization_integrations: [],
    user_organizations: [
      { user_id: GESTOR, organization_id: ORG, is_active: true, permission_profile_id: "p-gestor" },
      { user_id: VENDEDOR, organization_id: ORG, is_active: true, permission_profile_id: "p-vendedor" },
      { user_id: DE_FORA, organization_id: OUTRA, is_active: true, permission_profile_id: "p-gestor" },
    ],
    permission_profiles: [
      { id: "p-gestor", permissions: { can_manage_integrations: true } },
      { id: "p-vendedor", permissions: { can_manage_integrations: false } },
    ],
    custom_field_definitions: [
      { id: id("f", 1), organization_id: ORG, module: "opportunities", field_type: "select", name: "fato", label: "Fato" },
      { id: id("f", 2), organization_id: ORG, module: "opportunities", field_type: "file", name: "arquivo", label: "Arquivo" },
      { id: id("f", 9), organization_id: OUTRA, module: "opportunities", field_type: "text", name: "deles", label: "Deles" },
    ],
    data_export_credentials: [],
    integration_audit_logs: [],
  };
}

/** Banco simulado com filtros encadeados também em update. */
function banco(t = tabelas()) {
  const from = (nome: string) => {
    const filtros: ((x: Linha) => boolean)[] = [];
    let modo: "ler" | "mudar" = "ler", mudanca: Linha = {};
    const linhas = () => (t[nome] ?? []).filter((x) => filtros.every((f) => f(x)));
    const executar = () => {
      if (modo === "mudar") {
        t[nome] = (t[nome] ?? []).map((x) => (filtros.every((f) => f(x)) ? { ...x, ...mudanca } : x));
        return { data: null, error: null };
      }
      return { data: linhas(), error: null };
    };
    const q = {
      select: () => q,
      eq: (c: string, v: unknown) => (filtros.push((x) => x[c] === v), q),
      is: (c: string, v: unknown) => (filtros.push((x) => (x[c] ?? null) === v), q),
      order: () => q,
      maybeSingle: () => Promise.resolve({ data: linhas()[0] ?? null, error: null }),
      update: (m: Linha) => ((modo = "mudar"), (mudanca = m), q),
      insert: (linha: Linha) => {
        t[nome] = [...(t[nome] ?? []), { id: `novo-${(t[nome] ?? []).length + 1}`, expires_at: null, is_active: true, ...linha }];
        return Promise.resolve({ data: null, error: null });
      },
      then: (ok: (r: unknown) => unknown, erro?: (e: unknown) => unknown) => Promise.resolve(executar()).then(ok, erro),
    };
    return q;
  };
  return { db: { from } as Db, t };
}

let contador = 0;
async function chamar(corpo: unknown, opcoes: { quem?: string | null; b?: ReturnType<typeof banco>; agora?: Date } = {}) {
  const b = opcoes.b ?? banco();
  const r = await atender(new Request("http://local/data-export-manage", { method: "POST", body: JSON.stringify(corpo) }), {
    db: b.db,
    usuario: () => Promise.resolve(opcoes.quem === undefined ? GESTOR : opcoes.quem),
    cifrar: (s) => Promise.resolve(`cifrado:${s}`),
    endereco: "https://exemplo.local/functions/v1/data-export",
    agora: () => opcoes.agora ?? AGORA,
    aleatorio: (n) => new Uint8Array(n).fill(++contador),
  });
  return { status: r.status, corpo: await r.json(), t: b.t };
}

const CONFIG = { contato: ["nome", "cpf"], contrato: true, conversa: false, campos: [{ chave: "fato_gerador", campo_id: id("f", 1) }] };

Deno.test("só entra quem tem permissão de integrações na própria organização", async () => {
  assertEquals((await chamar({ action: "status", organization_id: ORG }, { quem: null })).status, 401);
  assertEquals((await chamar({ action: "status", organization_id: ORG }, { quem: VENDEDOR })).status, 403);
  assertEquals((await chamar({ action: "status", organization_id: ORG }, { quem: DE_FORA })).status, 403);
  assertEquals((await chamar({ action: "status", organization_id: "x" })).status, 400);
  assertEquals((await chamar({ action: "status", organization_id: ORG })).status, 200);
});

Deno.test("salvar: cria a conexão ligada; módulo e tipo vêm do banco", async () => {
  const b = banco();
  const r = await chamar({ action: "salvar", organization_id: ORG, config: CONFIG }, { b });
  assertEquals(r.status, 200);
  const [conexao] = b.t.organization_integrations;
  assertEquals(conexao.is_enabled, true);
  assertEquals(conexao.config_values, {
    contato: ["nome", "cpf"], contrato: true, conversa: false,
    campos: [{ chave: "fato_gerador", campo_id: id("f", 1), modulo: "opportunities", tipo: "select" }],
    documentos: false, situacao_conversa: false, motivo_texto: false,
  });
  // Salvar de novo atualiza a mesma linha.
  await chamar({ action: "salvar", organization_id: ORG, config: { ...CONFIG, contrato: false } }, { b });
  assertEquals(b.t.organization_integrations.length, 1);
  assertEquals((b.t.organization_integrations[0].config_values as Linha).contrato, false);
  assertEquals(b.t.integration_audit_logs.map((l) => l.action), ["config.saved", "config.saved"]);
});

Deno.test("salvar: documentos e situação da conversa; texto do motivo só junto com a situação", async () => {
  const b = banco();
  await chamar({ action: "salvar", organization_id: ORG, config: { ...CONFIG, documentos: true, motivo_texto: true } }, { b });
  const c1 = b.t.organization_integrations[0].config_values as Linha;
  assertEquals([c1.documentos, c1.situacao_conversa, c1.motivo_texto], [true, false, false]);
  await chamar({ action: "salvar", organization_id: ORG, config: { ...CONFIG, situacao_conversa: true, motivo_texto: true } }, { b });
  const c2 = b.t.organization_integrations[0].config_values as Linha;
  assertEquals([c2.documentos, c2.situacao_conversa, c2.motivo_texto], [false, true, true]);
  assertEquals((await chamar({ action: "salvar", organization_id: ORG, config: { ...CONFIG, documentos: "sim" } })).corpo, { error: "config_invalida" });
});

Deno.test("salvar recusa campo de outra organização, tipo sem suporte e dado de contato desconhecido", async () => {
  const campo = (campo_id: string) => ({ ...CONFIG, campos: [{ chave: "x", campo_id }] });
  assertEquals((await chamar({ action: "salvar", organization_id: ORG, config: campo(id("f", 9)) })).corpo, { error: "campo_desconhecido" });
  assertEquals((await chamar({ action: "salvar", organization_id: ORG, config: campo(id("f", 2)) })).corpo, { error: "tipo_nao_suportado" });
  assertEquals((await chamar({ action: "salvar", organization_id: ORG, config: { ...CONFIG, contato: ["senha"] } })).corpo, { error: "config_invalida" });
  assertEquals((await chamar({ action: "salvar", organization_id: ORG, config: { ...CONFIG, campos: [{ chave: "Com Espaço", campo_id: id("f", 1) }] } })).corpo, { error: "config_invalida" });
});

Deno.test("gerar chave: pede a configuração antes; segredo aparece uma vez e fica cifrado", async () => {
  const b = banco();
  assertEquals((await chamar({ action: "gerar_chave", organization_id: ORG }, { b })).corpo, { error: "save_config_first" });
  await chamar({ action: "salvar", organization_id: ORG, config: CONFIG }, { b });
  const r = await chamar({ action: "gerar_chave", organization_id: ORG }, { b });
  assertEquals(r.status, 200);
  assertMatch(r.corpo.key_id, /^sd_[0-9a-f]{20}$/);
  assertMatch(r.corpo.segredo, /^[0-9a-f]{64}$/);
  const [guardada] = b.t.data_export_credentials;
  assertEquals(guardada.secret_ciphertext, `cifrado:${r.corpo.segredo}`);
  assert(!JSON.stringify(b.t.integration_audit_logs).includes(r.corpo.segredo));
  // O status nunca devolve o segredo.
  const s = await chamar({ action: "status", organization_id: ORG }, { b });
  assert(!JSON.stringify(s.corpo).includes(r.corpo.segredo));
  assertEquals(s.corpo.chaves.map((c: Linha) => c.key_id), [r.corpo.key_id]);
});

Deno.test("trocar a chave: a antiga vale mais 24 horas; revogar corta na hora", async () => {
  const b = banco();
  await chamar({ action: "salvar", organization_id: ORG, config: CONFIG }, { b });
  const primeira = (await chamar({ action: "gerar_chave", organization_id: ORG }, { b })).corpo.key_id;
  const segunda = (await chamar({ action: "gerar_chave", organization_id: ORG }, { b })).corpo.key_id;
  const [a, n] = b.t.data_export_credentials;
  assertEquals([a.key_id, a.expires_at], [primeira, "2027-01-01T12:00:00.000Z"]);
  assertEquals([n.key_id, n.expires_at], [segunda, null]);
  const depois = await chamar({ action: "status", organization_id: ORG }, { b, agora: new Date("2027-01-01T13:00:00Z") });
  assertEquals(depois.corpo.chaves.map((c: Linha) => c.key_id), [segunda]);
  await chamar({ action: "revogar_chave", organization_id: ORG, key_id: segunda }, { b });
  assertEquals(b.t.data_export_credentials[1].is_active, false);
});

Deno.test("não mexe em chave de outra organização", async () => {
  const b = banco();
  b.t.data_export_credentials.push({ organization_id: OUTRA, key_id: "sd_deles", is_active: true, expires_at: null });
  await chamar({ action: "salvar", organization_id: ORG, config: CONFIG }, { b });
  await chamar({ action: "gerar_chave", organization_id: ORG }, { b });
  await chamar({ action: "revogar_chave", organization_id: ORG, key_id: "sd_deles" }, { b });
  assertEquals(b.t.data_export_credentials[0], { organization_id: OUTRA, key_id: "sd_deles", is_active: true, expires_at: null });
});

Deno.test("ação desconhecida e método errado", async () => {
  assertEquals((await chamar({ action: "apagar_tudo", organization_id: ORG })).status, 400);
  const r = await atender(new Request("http://local", { method: "GET" }), {
    db: banco().db, usuario: () => Promise.resolve(GESTOR), cifrar: (s) => Promise.resolve(s), endereco: "",
  });
  assertEquals(r.status, 405);
});
