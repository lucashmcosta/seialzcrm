// data-export-manage: configuração e chaves da saída de dados (Configurações → Integrações).
// verify_jwt=false: o token do usuário é conferido aqui, como em nammux-credential-manage.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { encryptIntegrationSecret } from "../_shared/integration-credentials.ts";
import { atender } from "./handler.ts";

const url = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

async function usuario(req: Request): Promise<string | null> {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: interno } = await admin.from("users").select("id").eq("auth_user_id", data.user.id).maybeSingle();
  return interno?.id ?? null;
}

Deno.serve((req) =>
  atender(req, { db: admin, usuario, cifrar: encryptIntegrationSecret, endereco: `${url}/functions/v1/data-export` })
);
