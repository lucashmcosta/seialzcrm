// Ações save_template e preview_template da edge email-settings (HTML próprio dos modelos).
import { assert, assertEquals } from "jsr:@std/assert";
import { previewTemplate, saveTemplate } from "../supabase/functions/email-settings/templates.ts";

const ORG = "00000000-0000-0000-0000-00000000000a";
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
const ler = async (r: Response) => ({ status: r.status, body: await r.json() });

function fakeAdmin(existe = true) {
  const chamadas: Array<{ table: string; op: string; payload?: unknown; filtros: string[] }> = [];
  // deno-lint-ignore no-explicit-any
  const from = (table: string): any => {
    const c = { table, op: "select", payload: undefined as unknown, filtros: [] as string[] };
    chamadas.push(c);
    const b = {
      select: () => b,
      insert: (p: unknown) => { c.op = "insert"; c.payload = p; return b; },
      update: (p: unknown) => { c.op = "update"; c.payload = p; return b; },
      eq: (k: string, v: string) => { c.filtros.push(`${k}=${v}`); return b; },
      is: (k: string, v: unknown) => { c.filtros.push(`${k} is ${v}`); return b; },
      single: () => Promise.resolve({ data: { id: "novo-id" }, error: null }),
      maybeSingle: () => Promise.resolve({
        data: table === "organizations" ? { name: "Empresa Exemplo" }
          : table === "organization_email_settings" ? { footer_text: "Empresa Exemplo LTDA" }
          : existe ? { id: "tpl-1" } : null, error: null }),
    };
    return b;
  };
  return { admin: { from }, chamadas };
}
const base = { name: "Boas-vindas", subject: "Oi {{contact.first_name}}", body: "Olá {{contact.first_name}}", is_marketing: true };

Deno.test("salvar: limpa o HTML e grava o modelo inteiro numa escrita, presa à org", async () => {
  const { admin, chamadas } = fakeAdmin();
  const r = await ler(await saveTemplate(admin, ORG, "u-1", { ...base, template_id: "11111111-1111-1111-1111-111111111111",
    html: '<p>Oi {{contact.first_name}}</p><script>x</script><a href="{{unsubscribe_url}}">Sair</a>' }, json));
  assertEquals(r.status, 200);
  assertEquals(r.body.html, '<p>Oi {{contact.first_name}}</p><a href="{{unsubscribe_url}}">Sair</a>');
  assert(r.body.avisos.some((a: string) => a.includes("<script>")));
  const up = chamadas.find((c) => c.op === "update")!;
  assertEquals(up.filtros, ["id=11111111-1111-1111-1111-111111111111", `organization_id=${ORG}`, "deleted_at is null"]);
  assertEquals((up.payload as Record<string, unknown>).html, r.body.html);
});

Deno.test("salvar: HTML perigoso ambíguo é recusado com o motivo, nada é gravado", async () => {
  const { admin, chamadas } = fakeAdmin();
  const r = await ler(await saveTemplate(admin, ORG, "u-1", { ...base, html: "<style>p{}</sty/**/le><img src=x onerror=alert(1)></style>" }, json));
  assertEquals(r.status, 400);
  assertEquals(r.body.error, "html_invalid");
  assert(r.body.erros.length > 0);
  assertEquals(chamadas.filter((c) => c.op !== "select").length, 0);
});

Deno.test("salvar: avisos de descadastro conforme o modelo", async () => {
  const mk = await ler(await saveTemplate(fakeAdmin().admin, ORG, null, { ...base, html: "<p>Oi</p>" }, json));
  assert(mk.body.avisos.some((a: string) => a.includes("vamos acrescentar")));
  const op = await ler(await saveTemplate(fakeAdmin().admin, ORG, null, { ...base, is_marketing: false, html: '<a href="{{unsubscribe_url}}">x</a>' }, json));
  assert(op.body.avisos.some((a: string) => a.includes("não é de marketing")));
  const pref = await ler(await saveTemplate(fakeAdmin().admin, ORG, null, { ...base, html: "<p>{{lead.nome}}</p>" }, json));
  assert(pref.body.avisos.some((a: string) => a.includes("{{lead.…}}")));
});

Deno.test("salvar: sem HTML grava html nulo (remover HTML); campos obrigatórios e descadastro fora do HTML", async () => {
  const { admin, chamadas } = fakeAdmin();
  const r = await ler(await saveTemplate(admin, ORG, "u-1", { ...base, html: "   " }, json));
  assertEquals(r.status, 200);
  const ins = chamadas.find((c) => c.op === "insert")!;
  assertEquals((ins.payload as Record<string, unknown>).html, null);
  assertEquals((ins.payload as Record<string, unknown>).organization_id, ORG);
  assertEquals((await ler(await saveTemplate(admin, ORG, null, { ...base, subject: "" }, json))).status, 400);
  assertEquals((await ler(await saveTemplate(admin, ORG, null, { ...base, body: "Sair: {{unsubscribe_url}}" }, json))).status, 400);
});

Deno.test("salvar: modelo de outra org ou excluído → não encontrado", async () => {
  const r = await ler(await saveTemplate(fakeAdmin(false).admin, ORG, null, { ...base, template_id: "11111111-1111-1111-1111-111111111111", html: "<p>x</p>" }, json));
  assertEquals(r.status, 404);
});

Deno.test("prévia: valores de exemplo, link de descadastro de exemplo e avisos", async () => {
  const r = await ler(await previewTemplate(fakeAdmin().admin, ORG, { ...base,
    html: '<html><body><h1>Oi {{contact.first_name}}</h1><p>{{custom.trilha}} — {{org.name}}</p></body></html>' }, json));
  assertEquals(r.body.ok, true);
  assertEquals(r.body.subject, "Oi Maria");
  assert(r.body.html.includes("<h1>Oi Maria</h1><p>exemplo de trilha — Empresa Exemplo</p>"));
  assert(r.body.html.includes("https://exemplo.invalid/descadastro"), "marketing sem marcador: bloco de exemplo");
  assert(r.body.html.includes("Empresa Exemplo LTDA"), "rodapé da org");
  const ruim = await ler(await previewTemplate(fakeAdmin().admin, ORG, { ...base, html: '<p style="color:{{contact.first_name}}">x</p>' }, json));
  assertEquals(ruim.body.ok, false);
  assert(ruim.body.erros[0].includes("CSS"));
});

Deno.test("auditoria da Fase 1: entrada acima de 256 KB e caractere NUL são recusados antes de limpar", async () => {
  const grande = await ler(await saveTemplate(fakeAdmin().admin, ORG, null, { ...base, html: `<p>${"a".repeat(300 * 1024)}</p>` }, json));
  assertEquals(grande.status, 400);
  assert(grande.body.erros[0].includes("256 KB"));
  const nul = await ler(await saveTemplate(fakeAdmin().admin, ORG, null, { ...base, body: "a\u0000b" }, json));
  assertEquals(nul.status, 400);
});

Deno.test("reauditoria: a prévia também recusa entrada grande ou com NUL antes de limpar", async () => {
  assertEquals((await ler(await previewTemplate(fakeAdmin().admin, ORG, { ...base, html: `<p>${"a".repeat(300 * 1024)}</p>` }, json))).status, 400);
  assertEquals((await ler(await previewTemplate(fakeAdmin().admin, ORG, { ...base, body: "a\u0000b", html: "<p>x</p>" }, json))).status, 400);
});
