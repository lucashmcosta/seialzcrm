// Prévia do HTML próprio de um modelo de e-mail. SEMPRE isolada: sandbox vazio = origem opaca, sem scripts,
// formulários, popups nem acesso à página ou à sessão do CRM. Imagens e links carregam de verdade (como ao abrir o
// e-mail): pixels de rastreio de construtores podem contar a prévia como abertura, e um clique navega dentro do
// iframe. É o único lugar do app que mostra HTML de modelo; não renderize esse HTML de outro jeito.
import { uiText } from '@/lib/ui-locale';

export function EmailHtmlPreview({ html, height = 420 }: { html: string; height?: number }) {
  return (
    <iframe
      title={uiText('Prévia do e-mail')}
      sandbox=""
      referrerPolicy="no-referrer"
      srcDoc={html}
      style={{ height }}
      className="w-full rounded-md border bg-white"
    />
  );
}
