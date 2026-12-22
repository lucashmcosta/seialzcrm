import { WIDGET_REGISTRY } from './registry';
import type { WidgetDefinition } from './types';

const byType = new Map<string, WidgetDefinition>();
for (const w of WIDGET_REGISTRY) for (const t of w.notificationTypes ?? []) byType.set(t, w);

/** Widget dono do tipo de notificação (declarado em notificationTypes), ou undefined para avisos do núcleo. */
export function widgetForNotification(type: string): WidgetDefinition | undefined {
  return byType.get(type);
}

export function widgetByKey(key: string): WidgetDefinition | undefined {
  return WIDGET_REGISTRY.find((w) => w.key === key);
}
