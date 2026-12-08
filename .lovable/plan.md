# Ligação fecha em menos de 1 segundo (Central)

## O que foi verificado
- O discador pede o token de voz ao servidor e recebe um token normalmente.
- Logo em seguida a Twilio recusa esse token: erro **20101 "Invalid access token"** (sinalização 53000). O aparelho é desregistrado e o discador fecha.
- Nada mudou do nosso lado: o código de voz não é alterado desde agosto e a configuração da integração Twilio Voice da Central não é alterada desde 20/10.
- Conclusão provável: a **chave de API da Twilio** usada para assinar o token (`SK1c6d…87eb`, conta `ACb232…d47e`) foi apagada/revogada na Twilio, ou a conta Twilio foi suspensa (ex.: saldo/cobrança). [INCERTO] qual dos dois — só a Twilio confirma.

## Passos
1. Conferir na Twilio (Console → Account → API keys & tokens) se a chave `SK1c6d…87eb` ainda existe, e em Billing se a conta está ativa com saldo.
2. Se a conta estiver suspensa: regularizar na Twilio; nada a mudar no sistema.
3. Se a chave sumiu/foi revogada: gerar chave nova. O servidor já cria uma chave nova sozinho quando a configuração não tem chave — basta limpar `api_key_sid` e `api_key_secret_encrypted` da integração Twilio Voice da Central (1 linha, com rollback guardando os valores atuais). Na próxima ligação, o token sai assinado pela chave nova.
4. Testar uma ligação e confirmar nos logs que o erro 20101 sumiu.

## Detalhes técnicos
- Integração: `organization_integrations.id = 5d91fcef-4367-49c8-8f83-3f58d52762ba`.
- Recriação automática: `supabase/functions/_shared/telephony/twilio.ts` (`ensureApiKey`, usa o auth token da conta). Se o auth token também estiver inválido, será preciso colar credenciais novas na tela de integração.
- Sem migration, sem deploy de função.
