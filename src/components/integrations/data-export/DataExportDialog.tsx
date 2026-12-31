import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Copy, Key, Warning } from '@phosphor-icons/react';
import { supabase } from '@/integrations/supabase/client';
import { useOrganization } from '@/hooks/useOrganization';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { CustomFieldPicker, type PickedField } from '@/components/custom-fields/CustomFieldPicker';
import { uiDateLocale, uiDatePattern, uiText, useUiLocale } from '@/lib/ui-locale';

// Mesma lista de _shared/data-export/logic.ts (DADOS_CONTATO e TIPOS_CAMPO). O servidor confere de novo.
const CONTACT_DATA = [
  ['nome', 'Nome'], ['cpf', 'CPF'], ['telefone', 'Telefone'], ['email', 'E-mail'], ['endereco', 'Endereço'],
] as const;
const FIELD_TYPES = ['text', 'textarea', 'select', 'date', 'multiselect', 'number', 'boolean', 'email', 'phone', 'url'] as const;

interface Config {
  contato: string[]; contrato: boolean; conversa: boolean; campos: PickedField[];
  documentos: boolean; situacao_conversa: boolean; motivo_texto: boolean;
}
interface Status {
  endereco: string;
  conexao: { is_enabled: boolean; config: (Config & { campos: (PickedField & { modulo: string; tipo: string })[] }) | null } | null;
  chaves: { key_id: string; criada_em: string; valida_ate: string | null; ultimo_uso_em: string | null }[];
}

const EMPTY: Config = { contato: ['nome'], contrato: false, conversa: false, campos: [], documentos: false, situacao_conversa: false, motivo_texto: false };

const ERRORS: Record<string, string> = {
  campo_desconhecido: 'Um dos campos escolhidos não existe mais. Recarregue e escolha de novo.',
  tipo_nao_suportado: 'Esse tipo de campo não pode sair por aqui.',
  config_invalida: 'Confira os nomes dos campos: só letras minúsculas, números e "_", começando por letra, sem repetir.',
  can_manage_integrations_required: 'Você não tem permissão para gerenciar integrações.',
  save_config_first: 'Salve o que vai sair antes de gerar a chave.',
};

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('data-export-manage', { body });
  if (error) {
    let code = '';
    try { code = (await (error as { context?: Response }).context?.clone().json())?.error ?? ''; } catch { /* mensagem padrão */ }
    throw new Error(ERRORS[code] ?? 'Não foi possível concluir a operação. Tente novamente.');
  }
  return data as T;
}

function CopyLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{uiText(label)}</Label>
      <div className="flex items-center gap-2">
        <code className="flex-1 break-all rounded bg-muted px-2 py-1 text-xs">{value}</code>
        <Button type="button" size="icon" variant="ghost" aria-label={uiText('Copiar')}
          onClick={() => navigator.clipboard.writeText(value).then(() => toast.success(uiText('Copiado')))}>
          <Copy className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function DataExportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  useUiLocale();
  const { organization } = useOrganization();
  const orgId = organization?.id;
  const qc = useQueryClient();
  const [config, setConfig] = useState<Config>(EMPTY);
  const [fresh, setFresh] = useState<{ key_id: string; segredo: string } | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);

  const status = useQuery({
    queryKey: ['data-export-status', orgId],
    enabled: open && !!orgId,
    queryFn: () => call<Status>({ action: 'status', organization_id: orgId }),
  });

  useEffect(() => {
    const saved = status.data?.conexao?.config;
    if (saved) setConfig({ ...EMPTY, ...saved, campos: saved.campos.map(({ campo_id, chave }) => ({ campo_id, chave })) });
  }, [status.data]);
  useEffect(() => { if (!open) setFresh(null); }, [open]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['data-export-status', orgId] });
    qc.invalidateQueries({ queryKey: ['organization-integrations'] });
  };
  const save = useMutation({
    mutationFn: () => call({ action: 'salvar', organization_id: orgId, config }),
    onSuccess: () => { toast.success(uiText('Saída de dados salva')); refresh(); },
    onError: (e: Error) => toast.error(uiText(e.message)),
  });
  const generate = useMutation({
    mutationFn: () => call<{ key_id: string; segredo: string }>({ action: 'gerar_chave', organization_id: orgId }),
    onSuccess: (r) => { setFresh({ key_id: r.key_id, segredo: r.segredo }); refresh(); },
    onError: (e: Error) => toast.error(uiText(e.message)),
  });
  const revoke = useMutation({
    mutationFn: (keyId: string) => call({ action: 'revogar_chave', organization_id: orgId, key_id: keyId }),
    onSuccess: () => { toast.success(uiText('Chave revogada')); setRevoking(null); refresh(); },
    onError: (e: Error) => toast.error(uiText(e.message)),
  });

  const toggleContact = (key: string, on: boolean) =>
    setConfig((c) => ({ ...c, contato: on ? [...new Set([...c.contato, key])] : c.contato.filter((k) => k !== key) }));
  const when = (iso: string | null) => (iso ? format(new Date(iso), uiDatePattern(true), { locale: uiDateLocale() }) : uiText('nunca'));
  const saved = !!status.data?.conexao;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{uiText('Saída de dados')}</DialogTitle>
          <DialogDescription>
            {uiText('Um sistema externo lê as vendas ganhas desta organização, só com o que você marcar abaixo. Ele só lê: não muda nada aqui.')}
          </DialogDescription>
        </DialogHeader>

        {status.isLoading && <p className="text-sm text-muted-foreground">{uiText('Carregando...')}</p>}
        {status.error && <Alert variant="destructive"><AlertDescription>{uiText((status.error as Error).message)}</AlertDescription></Alert>}

        {status.data && (
          <div className="space-y-6">
            <section className="space-y-3">
              <h3 className="text-sm font-semibold">{uiText('O que sai de cada venda')}</h3>
              <p className="text-xs text-muted-foreground">{uiText('Sempre saem o código da venda, a situação, a data de ganho e o código do contato.')}</p>
              <div className="grid grid-cols-2 gap-2">
                {CONTACT_DATA.map(([key, label]) => (
                  <div key={key} className="flex items-center gap-2">
                    <Checkbox id={`de-${key}`} checked={config.contato.includes(key)} onCheckedChange={(c) => toggleContact(key, c === true)} />
                    <label htmlFor={`de-${key}`} className="text-sm">{uiText(label)}</label>
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <Checkbox id="de-contrato" checked={config.contrato} onCheckedChange={(c) => setConfig((x) => ({ ...x, contrato: c === true }))} />
                  <label htmlFor="de-contrato" className="text-sm">{uiText('Contrato: situação e quem já assinou')}</label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox id="de-conversa" checked={config.conversa} onCheckedChange={(c) => setConfig((x) => ({ ...x, conversa: c === true }))} />
                  <label htmlFor="de-conversa" className="text-sm">{uiText('Código da conversa, para abrir no Seialz')}</label>
                </div>
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-semibold">{uiText('Acompanhamento')}</h3>
              <div className="flex items-start gap-2">
                <Checkbox id="de-documentos" checked={config.documentos} onCheckedChange={(c) => setConfig((x) => ({ ...x, documentos: c === true }))} />
                <label htmlFor="de-documentos" className="text-sm">
                  {uiText('Documentos: quais chegaram, quais estão a conferir e o que falta')}
                  <span className="block text-xs text-muted-foreground">{uiText('O que falta segue a mesma lista com que o agente de atendimento cobra. Só tipo, data e situação: nunca o arquivo.')}</span>
                </label>
              </div>
              <div className="flex items-start gap-2">
                <Checkbox id="de-situacao" checked={config.situacao_conversa}
                  onCheckedChange={(c) => setConfig((x) => ({ ...x, situacao_conversa: c === true, motivo_texto: c === true && x.motivo_texto }))} />
                <label htmlFor="de-situacao" className="text-sm">
                  {uiText('Situação da conversa: com o agente ou com a equipe, cobranças de documento e se a cliente está esperando')}
                  <span className="block text-xs text-muted-foreground">{uiText('Sem o texto das mensagens.')}</span>
                </label>
              </div>
              {config.situacao_conversa && (
                <div className="ml-6 flex items-start gap-2">
                  <Checkbox id="de-motivo" checked={config.motivo_texto} onCheckedChange={(c) => setConfig((x) => ({ ...x, motivo_texto: c === true }))} />
                  <label htmlFor="de-motivo" className="text-sm">
                    {uiText('Motivo da passagem para a equipe, em texto')}
                    <span className="block text-xs text-muted-foreground">{uiText('Pode trazer detalhes do caso. Marque só se o outro sistema for de uso interno.')}</span>
                  </label>
                </div>
              )}
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-semibold">{uiText('Campos personalizados')}</h3>
              <p className="text-xs text-muted-foreground">{uiText('Ao lado de cada campo marcado, o nome com que ele sai. Se alguém apagar ou mudar o tipo do campo, a saída para e avisa, em vez de mandar em branco.')}</p>
              <CustomFieldPicker value={config.campos} onChange={(campos) => setConfig((c) => ({ ...c, campos }))} allowedTypes={FIELD_TYPES} />
            </section>

            <Alert>
              <Warning className="h-4 w-4" />
              <AlertDescription>
                {uiText('Mande só o necessário. Documentos, arquivos e o texto das conversas nunca saem por aqui.')}
              </AlertDescription>
            </Alert>

            <div className="flex justify-end">
              <Button onClick={() => save.mutate()} disabled={save.isPending}>{uiText(saved ? 'Salvar' : 'Salvar e ligar')}</Button>
            </div>

            <section className="space-y-3 border-t pt-4">
              <h3 className="text-sm font-semibold">{uiText('Acesso')}</h3>
              <CopyLine label="Endereço" value={status.data.endereco} />
              <p className="text-xs text-muted-foreground">
                {uiText('Pedido POST com os cabeçalhos x-seialz-key-id, x-seialz-timestamp (segundos) e x-seialz-signature = "sha256=" + HMAC-SHA256(segredo, "{timestamp}.{corpo}"). Corpo: {"op":"ganhas"} ou {"op":"resumo"}.')}
              </p>

              {fresh && (
                <Alert>
                  <Key className="h-4 w-4" />
                  <AlertDescription className="space-y-2">
                    <p className="font-medium">{uiText('Copie agora: o segredo não aparece de novo.')}</p>
                    <CopyLine label="Chave" value={fresh.key_id} />
                    <CopyLine label="Segredo" value={fresh.segredo} />
                  </AlertDescription>
                </Alert>
              )}

              {status.data.chaves.length > 0 && (
                <ul className="space-y-2">
                  {status.data.chaves.map((k) => (
                    <li key={k.key_id} className="flex items-center justify-between gap-2 rounded border p-2 text-xs">
                      <div className="space-y-0.5">
                        <code>{k.key_id}</code>
                        <p className="text-muted-foreground">
                          {uiText('Criada em {data} · último uso: {uso}', { data: when(k.criada_em), uso: when(k.ultimo_uso_em) })}
                          {k.valida_ate && ` · ${uiText('vale até {data}', { data: when(k.valida_ate) })}`}
                        </p>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => setRevoking(k.key_id)}>{uiText('Revogar')}</Button>
                    </li>
                  ))}
                </ul>
              )}
              <Button variant="outline" onClick={() => generate.mutate()} disabled={!saved || generate.isPending}>
                {uiText(status.data.chaves.length ? 'Trocar chave' : 'Gerar chave')}
              </Button>
              {status.data.chaves.length > 0 && (
                <p className="text-xs text-muted-foreground">{uiText('Ao trocar, a chave atual continua valendo por 24 horas.')}</p>
              )}
            </section>
          </div>
        )}

        <ConfirmDialog
          open={!!revoking}
          onOpenChange={(o) => !o && setRevoking(null)}
          title={uiText('Revogar chave?')}
          description={uiText('O sistema que usa esta chave para de receber dados na hora.')}
          confirmText={uiText('Revogar')}
          variant="destructive"
          onConfirm={() => revoking && revoke.mutate(revoking)}
        />
      </DialogContent>
    </Dialog>
  );
}
