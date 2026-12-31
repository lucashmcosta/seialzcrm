// Nome técnico de um campo para sair num sistema externo: minúsculas, sem acento, com "_", até 40 letras.
export function suggestKey(source: string): string {
  const key = source.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
  return /^[a-z]/.test(key) ? key : `campo_${key}`.slice(0, 40);
}
