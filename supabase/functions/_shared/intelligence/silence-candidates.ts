// Perda por silêncio: só entram as conversas cuja cliente ainda tem oportunidade aberta numa
// etapa da regra. A ordem (mais antigas primeiro) é mantida.
export function silenceCandidates<T extends { contact_id: string | null }>(threads: T[], openContacts: Set<string>): T[] {
  return threads.filter((t) => !!t.contact_id && openContacts.has(t.contact_id));
}
