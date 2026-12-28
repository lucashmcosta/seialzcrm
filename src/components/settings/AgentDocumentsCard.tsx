// Ferramenta "Conferir documentos" (read_documents): o agente lê as fotos e PDFs que o cliente manda,
// guarda no cadastro do contato e diz o que ainda falta. Configuração por agente em
// tool_settings.read_documents: grupos do que pedir (qualquer tipo do grupo atende), tipos em que
// um lado basta, se tudo fica "a conferir" e o modelo do leitor. Os tipos vêm do catálogo habilitado.
import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Plus, TrashSimple } from '@phosphor-icons/react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

const TOOL = 'read_documents';
const DEFAULT_MODEL = 'claude-haiku-5-5';
const MODELS = [
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (padrão, mais barato)' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5' },
];

interface AgentRow {
  id: string;
  name: string;
  agent_type: string | null;
  enabled_tools: string[] | null;
  tool_settings: Record<string, unknown> | null;
}

interface DocType {
  code: string;
  name: string;
  has_two_sides: boolean;
}

interface Group {
  label: string;
  any_of: string[];
  /** Só pede quando o campo personalizado (nome interno) tem um destes valores. */
  when?: { field: string; in: string[] };
}

interface SelectField {
  name: string;
  label: string;
  options: string[];
}

interface Settings {
  model?: string;
  groups?: Group[];
  single_side_ok?: string[];
  review_all?: boolean;
  complete_summary?: string;
  screenshot_ok?: string[];
  [key: string]: unknown;
}

const HANDOFF = 'sales_handoff';

export function AgentDocumentsCard({ organizationId }: { organizationId: string }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [agentId, setAgentId] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [singleSideOk, setSingleSideOk] = useState<string[]>([]);
  const [reviewAll, setReviewAll] = useState(true);
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [completeSummary, setCompleteSummary] = useState('');
  const [screenshotOk, setScreenshotOk] = useState<string[]>([]);
  const [handoff, setHandoff] = useState(false);
  const [saving, setSaving] = useState(false);

  const agentsQuery = useQuery({
    queryKey: ['agent-documents-agents', organizationId],
    queryFn: async (): Promise<AgentRow[]> => {
      const { data, error } = await supabase.from('ai_agents')
        .select('id, name, agent_type, enabled_tools, tool_settings' as never)
        .eq('organization_id', organizationId)
        .order('is_enabled', { ascending: false }).order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as AgentRow[];
    },
  });

  const typesQuery = useQuery({
    queryKey: ['agent-documents-types', organizationId],
    queryFn: async (): Promise<DocType[]> => {
      const { data, error } = await supabase.from('organization_document_types')
        .select('sort_order, document_types!inner(code, name, has_two_sides, deleted_at)' as never)
        .eq('organization_id', organizationId).eq('is_enabled', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return ((data ?? []) as unknown as { document_types: DocType & { deleted_at: string | null } }[])
        .map((r) => r.document_types).filter((t) => t && !t.deleted_at);
    },
  });

  // Campos de escolha (ex.: fato gerador) para pedir um item só em alguns casos.
  const fieldsQuery = useQuery({
    queryKey: ['agent-documents-fields', organizationId],
    queryFn: async (): Promise<SelectField[]> => {
      const { data, error } = await supabase.from('custom_field_definitions')
        .select('name, label, options, field_type' as never)
        .eq('organization_id', organizationId).in('field_type', ['select', 'multiselect']);
      if (error) throw error;
      return ((data ?? []) as unknown as { name: string; label: string; options: { options?: { value: string }[] } | null }[])
        .map((f) => ({ name: f.name, label: f.label, options: (f.options?.options ?? []).map((o) => o.value).filter(Boolean) }))
        .filter((f) => f.options.length);
    },
  });

  const agents = useMemo(() => agentsQuery.data ?? [], [agentsQuery.data]);
  const fields = fieldsQuery.data ?? [];
  const types = useMemo(() => typesQuery.data ?? [], [typesQuery.data]);
  const agent = agents.find((a) => a.id === agentId) ?? null;

  // Abre no agente que já usa a ferramenta; senão no de atendimento; senão no primeiro.
  useEffect(() => {
    if (agentId || !agents.length) return;
    const withTool = agents.find((a) => (a.enabled_tools ?? []).includes(TOOL));
    setAgentId((withTool ?? agents.find((a) => a.agent_type === 'support') ?? agents[0]).id);
  }, [agents, agentId]);

  useEffect(() => {
    if (!agent) return;
    const s = (agent.tool_settings?.[TOOL] ?? {}) as Settings;
    setEnabled((agent.enabled_tools ?? []).includes(TOOL));
    setGroups(Array.isArray(s.groups) && s.groups.length
      ? s.groups.map((g) => ({ label: g.label ?? '', any_of: [...(g.any_of ?? [])], ...(g.when?.field ? { when: { field: g.when.field, in: [...(g.when.in ?? [])] } } : {}) }))
      : [{ label: '', any_of: [] }]);
    setCompleteSummary(typeof s.complete_summary === 'string' ? s.complete_summary : '');
    setScreenshotOk(Array.isArray(s.screenshot_ok) ? s.screenshot_ok : []);
    setHandoff((agent.tool_settings?.[HANDOFF] as { enabled?: boolean } | undefined)?.enabled === true);
    setSingleSideOk(Array.isArray(s.single_side_ok) ? s.single_side_ok : []);
    setReviewAll(s.review_all !== false);
    setModel(typeof s.model === 'string' && s.model ? s.model : DEFAULT_MODEL);
  }, [agent?.id, agent?.enabled_tools, agent?.tool_settings]); // eslint-disable-line react-hooks/exhaustive-deps

  const oneSidedInGroups = useMemo(() => {
    const used = new Set(groups.flatMap((g) => g.any_of));
    return types.filter((t) => !t.has_two_sides && used.has(t.code));
  }, [groups, types]);

  const twoSidedInGroups = useMemo(() => {
    const used = new Set(groups.flatMap((g) => g.any_of));
    return types.filter((t) => t.has_two_sides && used.has(t.code));
  }, [groups, types]);

  if (!agents.length) return null;

  const setGroup = (i: number, g: Group) => setGroups((prev) => prev.map((x, j) => (j === i ? g : x)));
  const toggleCode = (i: number, code: string) => {
    const g = groups[i];
    setGroup(i, { ...g, any_of: g.any_of.includes(code) ? g.any_of.filter((c) => c !== code) : [...g.any_of, code] });
  };
  const validGroups = groups
    .map((g) => ({ label: g.label.trim(), any_of: g.any_of, ...(g.when?.field && g.when.in.length ? { when: g.when } : {}) }))
    .filter((g) => g.label && g.any_of.length);
  const setWhenField = (i: number, field: string) => setGroup(i, { ...groups[i], when: field === 'always' ? undefined : { field, in: [] } });
  const toggleWhenValue = (i: number, value: string) => {
    const g = groups[i];
    if (!g.when) return;
    const has = g.when.in.includes(value);
    setGroup(i, { ...g, when: { ...g.when, in: has ? g.when.in.filter((v) => v !== value) : [...g.when.in, value] } });
  };

  const save = async () => {
    if (!agent) return;
    if (enabled && !validGroups.length) {
      toast({ title: 'Diga o que o agente deve pedir', description: 'Cada grupo precisa de um nome e de pelo menos um tipo de documento.', variant: 'destructive' });
      return;
    }
    setSaving(true);
    const tools = new Set(agent.enabled_tools ?? []);
    if (enabled) tools.add(TOOL); else tools.delete(TOOL);
    const saved = (agent.tool_settings?.[TOOL] ?? {}) as Settings;
    const settings: Settings = {
      ...saved,
      model,
      groups: validGroups,
      single_side_ok: singleSideOk.filter((c) => twoSidedInGroups.some((t) => t.code === c)),
      review_all: reviewAll,
      complete_summary: completeSummary.trim() || undefined,
      screenshot_ok: screenshotOk.filter((c) => oneSidedInGroups.some((t) => t.code === c)),
    };
    const { error } = await supabase.from('ai_agents')
      .update({
        enabled_tools: [...tools],
        tool_settings: {
          ...(agent.tool_settings ?? {}), [TOOL]: settings,
          ...(agent.agent_type === 'support' ? { [HANDOFF]: { ...((agent.tool_settings?.[HANDOFF] as object) ?? {}), enabled: handoff } } : {}),
        },
      } as never)
      .eq('id', agent.id);
    setSaving(false);
    if (error) {
      toast({ title: 'Não foi possível salvar', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Conferência de documentos salva' });
    qc.invalidateQueries({ queryKey: ['agent-documents-agents', organizationId] });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <FileText className="h-4 w-4" />
          Conferir documentos
        </CardTitle>
        <CardDescription>
          O agente lê as fotos e PDFs que o cliente manda, guarda no cadastro do contato (de pé, frente e verso num arquivo só)
          e diz o que ainda falta. Foto ilegível ou documento errado: ele pede outra. Usa a chave de IA da organização.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label>Agente</Label>
          <Select value={agentId} onValueChange={setAgentId}>
            <SelectTrigger><SelectValue placeholder="Escolha o agente" /></SelectTrigger>
            <SelectContent>
              {agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="agent-documents-enabled">Agente confere e guarda os documentos</Label>
          <Switch id="agent-documents-enabled" checked={enabled} onCheckedChange={setEnabled} />
        </div>

        <div className="space-y-3">
          <div>
            <Label>O que pedir</Label>
            <p className="text-xs text-muted-foreground">Cada grupo é um item da lista. Qualquer tipo marcado no grupo atende (ex.: RG ou CNH).</p>
          </div>
          {types.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhum tipo de documento habilitado. Habilite em Configurações › Documentos.</p>
          )}
          {groups.map((g, i) => (
            <div key={i} className="rounded-lg border p-3 space-y-2">
              <div className="flex items-center gap-2">
                <Input value={g.label} maxLength={80} placeholder="Nome do item, ex.: Documento de identidade" onChange={(e) => setGroup(i, { ...g, label: e.target.value })} />
                <Button type="button" variant="ghost" size="sm" title="Remover item" disabled={groups.length === 1} onClick={() => setGroups((prev) => prev.filter((_, j) => j !== i))}>
                  <TrashSimple className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {types.map((t) => (
                  <Button key={t.code} type="button" size="sm" variant={g.any_of.includes(t.code) ? 'secondary' : 'outline'} className="h-7 text-xs" onClick={() => toggleCode(i, t.code)}>
                    {t.name}
                  </Button>
                ))}
              </div>
              {fields.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">Pedir</span>
                  <Select value={g.when?.field ?? 'always'} onValueChange={(v) => setWhenField(i, v)}>
                    <SelectTrigger className="h-7 w-auto text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="always">sempre</SelectItem>
                      {fields.map((f) => <SelectItem key={f.name} value={f.name}>só quando {f.label} for</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {g.when && (fields.find((f) => f.name === g.when!.field)?.options ?? []).map((o) => (
                    <Button key={o} type="button" size="sm" className="h-7 text-xs" variant={g.when!.in.includes(o) ? 'secondary' : 'outline'} onClick={() => toggleWhenValue(i, o)}>
                      {o}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => setGroups((prev) => [...prev, { label: '', any_of: [] }])}>
            <Plus className="h-4 w-4 mr-1" />Adicionar item
          </Button>
        </div>

        {twoSidedInGroups.length > 0 && (
          <div className="space-y-2">
            <Label>Só um lado basta</Label>
            <p className="text-xs text-muted-foreground">Sem marcar, o agente pede frente e verso desses documentos.</p>
            <div className="flex flex-wrap gap-1.5">
              {twoSidedInGroups.map((t) => (
                <Button key={t.code} type="button" size="sm" className="h-7 text-xs" variant={singleSideOk.includes(t.code) ? 'secondary' : 'outline'}
                  onClick={() => setSingleSideOk((prev) => (prev.includes(t.code) ? prev.filter((c) => c !== t.code) : [...prev, t.code]))}>
                  {t.name}
                </Button>
              ))}
            </div>
          </div>
        )}

        {oneSidedInGroups.length > 0 && (
          <div className="space-y-2">
            <Label>Vale captura de tela</Label>
            <p className="text-xs text-muted-foreground">Print do aplicativo ou do site da empresa, com nome e endereço, conta como o documento (ex.: comprovante de residência).</p>
            <div className="flex flex-wrap gap-1.5">
              {oneSidedInGroups.map((t) => (
                <Button key={t.code} type="button" size="sm" className="h-7 text-xs" variant={screenshotOk.includes(t.code) ? 'secondary' : 'outline'}
                  onClick={() => setScreenshotOk((prev) => (prev.includes(t.code) ? prev.filter((c) => c !== t.code) : [...prev, t.code]))}>
                  {t.name}
                </Button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <div>
            <Label htmlFor="agent-documents-review">Tudo fica "a conferir" pela equipe</Label>
            <p className="text-xs text-muted-foreground">Desligado: só fica a conferir o que veio cortado ou com algo a confirmar.</p>
          </div>
          <Switch id="agent-documents-review" checked={reviewAll} onCheckedChange={setReviewAll} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="agent-documents-summary">Nota para a equipe quando tudo chegar</Label>
          <Input id="agent-documents-summary" value={completeSummary} maxLength={500} placeholder="Todos os documentos pedidos chegaram e estão no cadastro, a conferir." onChange={(e) => setCompleteSummary(e.target.value)} />
          <p className="text-xs text-muted-foreground">Com tudo no cadastro, a conversa volta para a equipe com esta nota.</p>
        </div>

        {agent?.agent_type === 'support' && (
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="agent-documents-handoff">Assume as clientes que assinaram com o agente comercial</Label>
              <p className="text-xs text-muted-foreground">Para quem usa o mesmo número: depois da assinatura, a conversa passa para este agente, que pede os documentos.</p>
            </div>
            <Switch id="agent-documents-handoff" checked={handoff} onCheckedChange={setHandoff} />
          </div>
        )}

        <div className="space-y-2">
          <Label>Modelo do leitor</Label>
          <Select value={model} onValueChange={setModel}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {MODELS.map((m) => <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Funciona com chave do Claude. Com só a chave da OpenAI, o agente segue como hoje (a equipe confere os anexos).</p>
        </div>

        <div className="flex justify-end">
          <Button type="button" onClick={save} disabled={saving || !agent}>{saving ? 'Salvando…' : 'Salvar'}</Button>
        </div>
      </CardContent>
    </Card>
  );
}
