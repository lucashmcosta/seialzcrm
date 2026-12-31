// data-export: saída de dados genérica, ligada por organização em Configurações → Integrações.
// verify_jwt=false: quem chama é um sistema externo; a autenticação é a chave da conexão mais a assinatura HMAC.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { decryptIntegrationSecret } from "../_shared/integration-credentials.ts";
import { atender } from "./handler.ts";

Deno.serve((req) =>
  atender(req, {
    db: createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } }),
    abrir: decryptIntegrationSecret,
  })
);
