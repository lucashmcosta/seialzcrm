import { useState } from 'react';
import { Bell, CheckCircle, DotsThreeVertical, EnvelopeSimple } from '@phosphor-icons/react';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { NotificationItem } from '@/components/notifications/NotificationItem';
import { useOrganization } from '@/hooks/useOrganization';
import { useNotificationCenter } from '@/hooks/useNotificationCenter';
import { useNotificationFollows } from '@/hooks/useNotificationFollows';
import { widgetForNotification } from '@/widgets/notifications';
import { useOpenNotification } from '@/hooks/useOpenNotification';
import { toast } from '@/hooks/use-toast';
import { uiText, useUiLocale } from '@/lib/ui-locale';
import {
  NOTIFICATION_CENTER_DAYS, notificationGroup, type CenterNotification, type NotificationGroup,
} from '@/lib/notificationCenter';

const GROUPS: { value: NotificationGroup; label: string }[] = [
  { value: 'all', label: 'Todos os grupos' },
  { value: 'task', label: 'Tarefas' },
  { value: 'opportunity', label: 'Oportunidades' },
  { value: 'conversation', label: 'Conversas' },
  { value: 'alert', label: 'Alertas' },
  { value: 'module', label: 'Widgets e integrações' },
  { value: 'other', label: 'Outros' },
];

/** Página "Ver todas": o histórico dos últimos 30 dias. O dia a dia fica na prévia do menu lateral. */
export default function NotificationsPage() {
  useUiLocale();
  const { organization } = useOrganization();
  const { data, isLoading, error, setRead, markAllRead } = useNotificationCenter(organization?.id);
  const openNotification = useOpenNotification(setRead);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [group, setGroup] = useState<NotificationGroup>('all');
  // De quem: todas, só as minhas, todas as acompanhadas ou de uma pessoa acompanhada (id).
  const [person, setPerson] = useState<string>('all');
  const follows = useNotificationFollows(organization?.id);

  const items = data ?? [];
  const unread = items.filter((n) => !n.read_at).length;
  // Pessoas que aparecem nas cópias (acompanhadas direto, pela equipe ou pela organização).
  const copyOwners = [...new Set(items.map((n) => n.about_user_id).filter((id): id is string => !!id))]
    .map((id) => ({ id, name: follows.names.get(id) || uiText('Outro usuário') }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const matchesPerson = (n: CenterNotification) =>
    person === 'all' || (person === 'mine' ? !n.about_user_id
      : person === 'followed' ? !!n.about_user_id : n.about_user_id === person);
  const shown = items.filter((n) =>
    (filter === 'all' || !n.read_at) && (group === 'all' || notificationGroup(n.type, !!widgetForNotification(n.type)) === group) && matchesPerson(n));

  const toggleRead = async (n: CenterNotification) => {
    const err = await setRead(n.id, !n.read_at);
    if (err) toast({ title: uiText('Não foi possível atualizar a notificação'), description: err.message, variant: 'destructive' });
  };

  const readAll = async () => {
    const err = await markAllRead();
    if (err) toast({ title: uiText('Não foi possível marcar como lidas'), description: err.message, variant: 'destructive' });
  };

  return (
    <Layout>
      <div className="mx-auto max-w-3xl space-y-4 p-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">{uiText('Notificações')}</h1>
            <p className="text-sm text-muted-foreground">
              {uiText('Avisos para você dos últimos {0} dias. Mensagens de conversa ficam no Comercial e no Atendimento.', { 0: NOTIFICATION_CENTER_DAYS })}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void readAll()} disabled={unread === 0}>
            <CheckCircle size={16} className="mr-2" />
            {uiText('Marcar todas como lidas')}
          </Button>
        </header>

        <div className="flex flex-wrap items-center gap-2">
          <Tabs value={filter} onValueChange={(v) => setFilter(v as 'all' | 'unread')}>
            <TabsList>
              <TabsTrigger value="all">{uiText('Todas')}</TabsTrigger>
              <TabsTrigger value="unread">{unread > 0 ? uiText('Não lidas ({0})', { 0: unread }) : uiText('Não lidas')}</TabsTrigger>
            </TabsList>
          </Tabs>
          <Select value={group} onValueChange={(v) => setGroup(v as NotificationGroup)}>
            <SelectTrigger className="h-9 w-[190px]" aria-label={uiText('Grupo')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GROUPS.map((g) => <SelectItem key={g.value} value={g.value}>{uiText(g.label)}</SelectItem>)}
            </SelectContent>
          </Select>
          {copyOwners.length > 0 && (
            <Select value={person} onValueChange={setPerson}>
              <SelectTrigger className="h-9 w-[220px]" aria-label={uiText('De quem')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{uiText('Minhas e acompanhadas')}</SelectItem>
                <SelectItem value="mine">{uiText('Só as minhas')}</SelectItem>
                <SelectItem value="followed">{uiText('Só as acompanhadas')}</SelectItem>
                {copyOwners.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>

        {isLoading && <p className="text-sm text-muted-foreground">{uiText('Carregando…')}</p>}
        {error && <p className="text-sm text-destructive">{(error as Error).message}</p>}

        {!isLoading && !error && shown.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-lg border py-12 text-center text-sm text-muted-foreground">
            <Bell size={28} weight="light" />
            {filter === 'unread' ? uiText('Nenhuma notificação não lida.') : uiText('Nenhuma notificação.')}
          </div>
        )}

        {shown.length > 0 && (
          <ul className="divide-y rounded-lg border">
            {shown.map((n) => (
              <NotificationItem
                key={n.id}
                n={n}
                aboutName={n.about_user_id ? follows.names.get(n.about_user_id) : undefined}
                onOpen={(x) => void openNotification(x)}
                actions={(
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={uiText('Mais opções')}>
                        <DotsThreeVertical size={16} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => void toggleRead(n)}>
                        {n.read_at
                          ? <><EnvelopeSimple size={16} className="mr-2" />{uiText('Marcar como não lida')}</>
                          : <><CheckCircle size={16} className="mr-2" />{uiText('Marcar como lida')}</>}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              />
            ))}
          </ul>
        )}
      </div>
    </Layout>
  );
}
