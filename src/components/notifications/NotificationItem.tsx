import { formatDistanceToNow } from 'date-fns';
import {
  Bell, ChatCircleText, CheckSquare, ClockCountdown, Eye, PhoneX, Signature, Trophy, Warning,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { uiDateLocale, uiText } from '@/lib/ui-locale';
import { widgetForNotification } from '@/widgets/notifications';
import { notificationTarget, notificationTone, type CenterNotification, type NotificationTone } from '@/lib/notificationCenter';

export const NOTIFICATION_TONE: Record<NotificationTone, { icon: Icon; className: string }> = {
  task: { icon: CheckSquare, className: 'bg-primary/10 text-primary' },
  task_late: { icon: ClockCountdown, className: 'bg-destructive/10 text-destructive' },
  opportunity: { icon: Trophy, className: 'bg-success/10 text-success' },
  document: { icon: Signature, className: 'bg-success/10 text-success' },
  call: { icon: PhoneX, className: 'bg-destructive/10 text-destructive' },
  alert: { icon: Warning, className: 'bg-warning/10 text-warning' },
  conversation: { icon: ChatCircleText, className: 'bg-primary/10 text-primary' },
  info: { icon: Bell, className: 'bg-muted text-muted-foreground' },
};

interface NotificationItemProps {
  n: CenterNotification;
  onOpen: (n: CenterNotification) => void;
  /** Ações à direita (ex.: menu ⋮ da página). */
  actions?: ReactNode;
  compact?: boolean;
  /** Nome da pessoa acompanhada, quando é uma cópia de acompanhamento. */
  aboutName?: string;
}

/** Linha de notificação, igual na prévia do menu e na página "Ver todas". */
export function NotificationItem({ n, onOpen, actions, compact = false, aboutName }: NotificationItemProps) {
  const widget = widgetForNotification(n.type);
  const tone = widget ? { icon: widget.icon, className: 'bg-primary/10 text-primary' } : NOTIFICATION_TONE[notificationTone(n.type)];
  const ToneIcon = tone.icon;
  const read = !!n.read_at;
  const clickable = !!notificationTarget(n);
  return (
    <li className={cn('group flex gap-3', compact ? 'px-3 py-2.5' : 'p-3', !read && 'bg-muted/40')}>
      <button
        type="button"
        onClick={() => onOpen(n)}
        className={cn('flex min-w-0 flex-1 gap-3 text-left', clickable ? 'cursor-pointer' : 'cursor-default')}
      >
        <span className={cn('flex shrink-0 items-center justify-center rounded-md', compact ? 'h-7 w-7' : 'h-8 w-8', tone.className)}>
          <ToneIcon size={compact ? 14 : 16} />
        </span>
        <span className="min-w-0 flex-1">
          {n.about_user_id && (
            <span className="mb-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <Eye size={12} />
              {aboutName ? uiText('Acompanhando {0}', { 0: aboutName }) : uiText('Acompanhando outro usuário')}
            </span>
          )}
          <span className={cn('block text-sm', read ? 'text-muted-foreground' : 'font-medium text-foreground')}>
            {n.title}
          </span>
          {n.body && (
            <span className={cn('mt-0.5 block text-xs text-muted-foreground', compact ? 'line-clamp-1' : 'line-clamp-2')}>
              {n.body}
            </span>
          )}
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: uiDateLocale() })}
          </span>
        </span>
      </button>
      <div className="flex shrink-0 flex-col items-center gap-1">
        {!read && <span className="mt-1.5 h-2 w-2 rounded-full bg-primary" aria-label={uiText('Não lida')} />}
        {actions}
      </div>
    </li>
  );
}
