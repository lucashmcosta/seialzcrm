# Ligação fecha em menos de 1 segundo (Central)

## Causa confirmada
- A integração de voz da Central usa a conta Twilio **Kairos** (`ACb232…d47e`), que aparece como **Suspended** no Console da Twilio.
- Com a conta suspensa, a Twilio recusa o token de voz (erro 20101 "Invalid access token") e o discador fecha na hora.
- Nada mudou no sistema: o código de voz é o mesmo desde agosto, e a configuração não muda desde 20/10.

## Passos
1. Na Twilio, reativar a conta Kairos (Billing: saldo/pagamento, ou o motivo da suspensão no Console). Nada muda no sistema.
2. Testar uma ligação e confirmar nos logs que o erro 20101 sumiu.
3. Alternativa, se a Kairos não voltar: trocar a integração Twilio Voice da Central para uma conta ativa (ex.: Divus-Twilio). Isso exige número de telefone, TwiML App e credenciais nessa conta, cadastrados na tela de integração. Avisar que o número atual (+55 11 5028-6860) pertence à Kairos.

## Detalhes técnicos
- Integração: `organization_integrations.id = 5d91fcef-4367-49c8-8f83-3f58d52762ba`.
- Sem migration, sem deploy de função.
