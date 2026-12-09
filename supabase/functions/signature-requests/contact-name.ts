// Nome do cliente no contrato: o nome completo do contato manda; colunas separadas só como fallback.
export function contactNameParts(c: { full_name?: unknown; first_name?: unknown; last_name?: unknown }) {
  const v = (s: unknown) => (typeof s === "string" ? s : s == null ? "" : String(s)).trim();
  const parts = v(c.full_name).split(/\s+/).filter(Boolean);
  if (parts.length) return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
  return { firstName: v(c.first_name), lastName: v(c.last_name) };
}
