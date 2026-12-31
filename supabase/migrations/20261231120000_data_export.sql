-- Saída de dados: integração genérica para um sistema externo ler, por organização, as vendas ganhas
-- com o que a própria organização escolher (contato, contrato, conversa, campos personalizados).
-- Ver docs/integrations/data-export/README.md e ADR-0016.
--
-- Configuração: organization_integrations.config_values da linha com slug 'data-export'.
-- Chaves: data_export_credentials, uma ou mais por organização, segredo cifrado (INTEGRATION_CREDENTIALS_KEY).

-- 1) Catálogo
INSERT INTO public.admin_integrations (slug, name, description, status, category, sort_order, config_schema)
VALUES (
  'data-export',
  'Saída de dados',
  'Deixa um sistema externo ler as vendas ganhas, só com os dados que você marcar. Acesso por chave e assinatura HMAC, somente leitura.',
  'beta',
  'other',
  110,
  '{"fields": []}'::jsonb
)
ON CONFLICT (slug) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      category = EXCLUDED.category,
      config_schema = EXCLUDED.config_schema,
      updated_at = now();

-- 2) Chaves de acesso. Só o servidor lê: nem membros da organização veem o segredo cifrado.
CREATE TABLE IF NOT EXISTS public.data_export_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  key_id text NOT NULL,
  secret_ciphertext text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  valid_from timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  last_used_at timestamptz,
  created_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- A chave chega sozinha no pedido e é por ela que se acha a organização: tem de ser única no sistema.
  CONSTRAINT data_export_credentials_key_unique UNIQUE (key_id),
  CONSTRAINT data_export_credentials_key_format CHECK (key_id ~ '^sd_[0-9a-f]{20}$'),
  CONSTRAINT data_export_credentials_expiry_check CHECK (expires_at IS NULL OR expires_at >= valid_from)
);

CREATE INDEX IF NOT EXISTS idx_data_export_credentials_org
  ON public.data_export_credentials (organization_id, is_active, created_at DESC);

ALTER TABLE public.data_export_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.data_export_credentials FROM public, anon, authenticated;
GRANT ALL ON public.data_export_credentials TO service_role;

DROP TRIGGER IF EXISTS trg_data_export_credentials_updated ON public.data_export_credentials;
CREATE TRIGGER trg_data_export_credentials_updated
BEFORE UPDATE ON public.data_export_credentials
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

COMMENT ON TABLE public.data_export_credentials IS
  'Chaves da saída de dados (data-export). Segredo cifrado com INTEGRATION_CREDENTIALS_KEY; só service_role acessa.';
