// ai_agents.enabled_tools é jsonb. O filtro "contém" do supabase-js transforma uma lista JS em {x},
// que é formato de array do Postgres e o banco recusa para jsonb (22P02); a busca volta vazia.
// Passar o JSON pronto (["x"]) faz o filtro funcionar.
export function enabledToolFilter(tool: string): string {
  return JSON.stringify([tool]);
}
