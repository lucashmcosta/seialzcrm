import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useOrganization } from '@/hooks/useOrganization';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { uiText } from '@/lib/ui-locale';
import { suggestKey } from '@/lib/custom-field-key';

export type FieldModule = 'contacts' | 'opportunities';
export interface PickedField { campo_id: string; chave: string }
interface Def { id: string; module: FieldModule; name: string; label: string; field_type: string; order_index: number }

const MODULE_LABEL: Record<FieldModule, string> = { opportunities: 'Oportunidade', contacts: 'Contato' };

/**
 * Escolha de campos personalizados da organização, com o nome com que cada um sai.
 * Reutilizável: quem usa decide os módulos e os tipos aceitos.
 */
export function CustomFieldPicker({ value, onChange, modules = ['opportunities', 'contacts'], allowedTypes, disabled = false }: {
  value: PickedField[];
  onChange: (next: PickedField[]) => void;
  modules?: FieldModule[];
  allowedTypes?: readonly string[];
  disabled?: boolean;
}) {
  const { organization } = useOrganization();
  const orgId = organization?.id;
  const defs = useQuery({
    queryKey: ['custom-field-defs-picker', orgId, modules.join(',')],
    enabled: !!orgId,
    queryFn: async () => {
      const { data, error } = await supabase.from('custom_field_definitions')
        .select('id,module,name,label,field_type,order_index')
        .eq('organization_id', orgId!).in('module', modules).order('order_index');
      if (error) throw error;
      return (data ?? []) as Def[];
    },
  });

  if (defs.isLoading) return <p className="text-sm text-muted-foreground">{uiText('Carregando campos...')}</p>;
  if (defs.error) return <p className="text-sm text-destructive">{uiText('Não foi possível carregar os campos.')}</p>;
  const list = (defs.data ?? []).filter((d) => !allowedTypes || allowedTypes.includes(d.field_type));
  if (!list.length) return <p className="text-sm text-muted-foreground">{uiText('Nenhum campo personalizado disponível.')}</p>;

  const picked = new Map(value.map((v) => [v.campo_id, v]));
  const toggle = (d: Def, on: boolean) => {
    if (!on) return onChange(value.filter((v) => v.campo_id !== d.id));
    const used = new Set(value.map((v) => v.chave));
    let key = suggestKey(d.name || d.label), n = 2;
    while (used.has(key)) key = `${suggestKey(d.name || d.label).slice(0, 36)}_${n++}`;
    onChange([...value, { campo_id: d.id, chave: key }]);
  };
  const rename = (id: string, chave: string) => onChange(value.map((v) => (v.campo_id === id ? { ...v, chave } : v)));

  return (
    <div className="space-y-2">
      {modules.map((m) => {
        const items = list.filter((d) => d.module === m);
        if (!items.length) return null;
        return (
          <div key={m} className="space-y-1">
            <p className="text-xs font-medium uppercase text-muted-foreground">{uiText(MODULE_LABEL[m])}</p>
            {items.map((d) => {
              const p = picked.get(d.id);
              return (
                <div key={d.id} className="flex items-center gap-3 py-1">
                  <Checkbox id={`cf-${d.id}`} checked={!!p} disabled={disabled} onCheckedChange={(c) => toggle(d, c === true)} />
                  <label htmlFor={`cf-${d.id}`} className="min-w-0 flex-1 text-sm">{d.label}</label>
                  {p && (
                    // O Input já vem embrulhado num "w-full": sem a largura fixa aqui, ele espreme o nome do campo.
                    <div className="w-56 shrink-0">
                      <Input
                        aria-label={uiText('Nome com que o campo sai')}
                        className="h-8 font-mono text-xs"
                        value={p.chave}
                        disabled={disabled}
                        onChange={(e) => rename(d.id, e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 40))}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
