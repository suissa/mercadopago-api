# 🧪 Guia de Credenciais de Teste - Mercado Pago

## 📋 Como Obter Credenciais de Teste

1. **Acesse sua conta no Mercado Pago**: https://www.mercadopago.com.br
2. **Vá para o painel de desenvolvedores**: Suas integrações > Credenciais
3. **Selecione "Credenciais de teste"**
4. **Copie o Access Token** (começa com `TEST-`)
5. **Copie a Public Key** (começa com `TEST-`)

## 🔧 Configuração do Ambiente

1. **Crie o arquivo `.env`** (copie do `env.example`):
```bash
cp env.example .env
```

2. **Configure suas credenciais no `.env`**:
```env
MERCADOPAGO_ACCESS_TOKEN=TEST-1234567890-123456-abcdef123456789-abcdef12
MERCADOPAGO_PUBLIC_KEY=TEST-ab12cd34-1234-5678-9abc-def123456789
```

## 👤 Credenciais de Comprador de Teste

Para testar pagamentos, use estas credenciais de comprador:

### 🇧🇷 Brasil
- **Email**: `test_user_123456@testuser.com`
- **Senha**: `qatest123`
- **CPF**: `11144477735`

### 🏪 Outros dados do comprador
- **Nome**: João Silva
- **Telefone**: (11) 99999-9999
- **Endereço**: Rua das Flores, 123 - CEP: 01234-567

## 💳 Cartões de Teste para Brasil

| Bandeira | Número | CVV | Validade |
|----------|--------|-----|----------|
| **Visa** | `4013 5406 8274 6260` | 123 | 12/25 |
| **Mastercard** | `5031 7557 3453 0604` | 123 | 12/25 |
| **American Express** | `3711 803032 57522` | 1234 | 12/25 |
| **Elo** | `5067 2686 5051 7446` | 123 | 12/25 |

### 💡 Dicas para os cartões:
- **Nome**: Qualquer nome
- **Validade**: Qualquer data futura
- **Documento**: 12345678909

## 🚀 Scripts Disponíveis

### 1. Script Completo com Logs Detalhados
```bash
node script-preferencia.mjs
```

### 2. Script Simples (seu exemplo)
```bash
node teste-preferencia-simples.mjs
```

### 3. Via yarn/npm scripts
```bash
yarn test         # Testa pagamentos
yarn test:pix     # Testa PIX
```

## 🔍 Testando a Preferência

1. **Execute um dos scripts acima**
2. **Copie o link `sandbox_init_point`** do resultado
3. **Abra o link no navegador**
4. **Faça login com as credenciais de teste**:
   - Email: `test_user_123456@testuser.com`
   - Senha: `qatest123`
5. **Use um cartão de teste** da tabela acima
6. **Complete o pagamento**

## ❗ Resolução de Problemas

### Erro 403 - UNAUTHORIZED
```json
{
  "success": false,
  "error": {
    "message": "At least one policy returned UNAUTHORIZED.",
    "status": 403
  }
}
```

**Possíveis causas:**
1. **Access Token incorreto** - Verifique se está usando credenciais de teste
2. **Access Token de produção** - Para testes, use token que comece com `TEST-`
3. **Aplicação não aprovada** - Verifique se sua aplicação está ativa no painel
4. **Ambiente incorreto** - Certifique-se de estar usando URLs de sandbox

**Soluções:**
1. ✅ Use credenciais que começam com `TEST-`
2. ✅ Verifique se o `.env` está sendo carregado
3. ✅ Confirme que a aplicação está ativa no painel MP
4. ✅ Use `sandbox_init_point` para testes

### Erro de SSL/HTTPS
Se estiver testando localmente, certifique-se de que:
- Sua aplicação aceita HTTPS para webhooks
- Use URLs públicas para `notification_url`
- Configure ngrok ou similar para exposição local

## 📚 Links Úteis

- [Documentação Mercado Pago](https://www.mercadopago.com.br/developers)
- [Credenciais de Teste](https://www.mercadopago.com.br/developers/pt/guides/additional-info/your-integrations/credentials)
- [Cartões de Teste](https://www.mercadopago.com.br/developers/pt/guides/additional-info/test-cards)
- [Webhook Testing](https://webhook.site)

## 🛡️ Segurança

⚠️ **NUNCA commite credenciais reais no Git!**

- Use sempre o `.env` para credenciais
- Mantenha o `.env` no `.gitignore`
- Para produção, configure as variáveis no servidor
- Monitore suas credenciais no painel do MP
