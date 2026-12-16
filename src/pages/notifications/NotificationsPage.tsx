import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import {
  Bell, ChatCircleText, CheckCircle, CheckSquare, ClockCountdown, DotsThreeVertical, EnvelopeSimple, Trophy, Warning,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { supabase } from '@/integrations/supabase/client';
import { useOrganization } from '@/hooks/useOrganization';
import { useNotificationCenter } from '@/hooks/useNotificationCenter';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { uiDateLocale, uiText, useUiLocale } from '@/lib/ui-locale';
import {
  NOTIFICATION_CENTER_DAYS, notificationTarget, notificationTone, threadRoute,
  type CenterNotification, type NotificationTone,
} from '@/lib/notificationCenter';

const TONE: Record<NotificationTone, { icon: Icon; className: string }> = {
  task: { icon: CheckSquare, className: 'bg-primary/10 text-primary' },
  task_late: { icon: ClockCountdown, className: 'bg-destructive/10 text-destructive' },
  opportunity: { icon: Trophy, className: 'bg-success/10 text-success' },
  alert: { icon: Warning, className: 'bg-warning/10 text-warning' },
  conversation: { icon: ChatCircleText, className: 'bg-primary/10 text-primary' },
  info: { icon: Bell, className: 'bg-muted text-muted-foreground' },
};

/** A notificação pode apontar para a conversa ou para uma mensagem dela. */
async function resolveThread(entityId: string): Promise<string> {
  const { data: thread } = await supabase
    .from('message_threads').select('id, business_context').eq('id', entityId).maybeSingle();
  if (thread) return threadRoute(thread.id, thread.business_context);
  const { data: message } = await supabase
    .from('messages').select('thread_id, message_threads ( id, business_context )').eq('id', entityId).maybeSingle();
  const row = message as { thread_id: string | null; message_threads: { id: string; business_context: string | null } | null } | null;
  return threadRoute(row?.message_threads?.id ?? row?.thread_id ?? null, row?.message_threads?.business_context ?? null);
}

export default function NotificationsPage() {
  useUiLocale();
  const navigate = useNavigate();
  const { organization } = useOrganization();
  const { data, isLoading, error, setRead, markAllRead } = useNotificationCenter(organization?.id);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const items = data ?? [];
  const unread = items.filter((n) => !n.read_at).length;
  const shown = filter === 'unread' ? items.filter((n) => !n.read_at) : items;

  const open = async (n: CenterNotification) => {
    if (!n.read_at) void setRead(n.id, true);
    const target = notificationTarget(n);
    if (!target) return;
    navigate(target.kind === 'route' ? target.to : await resolveThread(target.id));
  };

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
      <div className="max-w-3xl mx-auto p-4 space-y-4">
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

        <Tabs value={filter} onValueChange={(v) => setFilter(v as 'all' | 'unread')}>
          <TabsList>
            <TabsTrigger value="all">{uiText('Todas')}</TabsTrigger>
            <TabsTrigger value="unread">{unread > 0 ? uiText('Não lidas ({0})', { 0: unread }) : uiText('Não lidas')}</TabsTrigger>
          </TabsList>
        </Tabs>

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
            {shown.map((n) => {
              const tone = TONE[notificationTone(n.type)];
              const ToneIcon = tone.icon;
              const read = !!n.read_at;
              const clickable = !!notificationTarget(n);
              return (
                <li key={n.id} className={cn('group flex gap-3 p-3', !read && 'bg-muted/40')}>
                  <button
                    type="button"
                    onClick={() => void open(n)}
                    className={cn('flex min-w-0 flex-1 gap-3 text-left', clickable ? 'cursor-pointer' : 'cursor-default')}
                  >
                    <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-md', tone.className)}>
                      <ToneIcon size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn('block text-sm', read ? 'text-muted-foreground' : 'font-medium text-foreground')}>
                        {n.title}
                      </span>
                      {n.body && <span className="mt-0.5 block text-xs text-muted-foreground line-clamp-2">{n.body}</span>}
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: uiDateLocale() })}
                      </span>
                    </span>
                  </button>
                  <div className="flex shrink-0 flex-col items-center gap-1">
                    {!read && <span className="mt-1.5 h-2 w-2 rounded-full bg-primary" aria-label={uiText('Não lida')} />}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={uiText('Mais opções')}>
                          <DotsThreeVertical size={16} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => void toggleRead(n)}>
                          {read
                            ? <><EnvelopeSimple size={16} className="mr-2" />{uiText('Marcar como não lida')}</>
                            : <><CheckCircle size={16} className="mr-2" />{uiText('Marcar como lida')}</>}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Layout>
  );
}
