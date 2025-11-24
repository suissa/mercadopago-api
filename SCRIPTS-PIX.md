# 📱 Scripts PIX - Guia Rápido

Scripts para gerar pagamentos PIX de forma rápida e simples.

## 🚀 Scripts Disponíveis

### 1. **PIX Rápido** (Recomendado)
```bash
node pix-rapido.mjs [valor]
```

**Exemplos:**
```bash
node pix-rapido.mjs        # R$ 100 (padrão)
node pix-rapido.mjs 50     # R$ 50
node pix-rapido.mjs 250    # R$ 250
```

### 2. **PIX Completo com Relatório**
```bash
npx tsx src/test/pix-test.ts
```

### 3. **Todos os Testes**
```bash
yarn test
```

## 📋 O que você recebe

✅ **ID do Pagamento**  
✅ **Status** (pending, approved, etc.)  
✅ **QR Code PIX** (código para copiar/colar)  
✅ **URL do Comprovante**  
✅ **Data e hora da criação**  

## 🔧 Pré-requisitos

1. **Servidor rodando**:
   ```bash
   npx tsx src/server.ts
   ```

2. **Credenciais configuradas** no `.env`

## 📱 Exemplo de Saída

```
💸 Criando PIX de R$ 100...

✅ PIX CRIADO COM SUCESSO!
🆔 ID: 1324647136
💰 Valor: R$ 100
📊 Status: pending
📅 Data: 2025-09-04T04:55:39.498-04:00

📱 QR CODE PIX:
00020126580014br.gov.bcb.pix0136b76aa9c2-2ec4-4110-954e-ebfe34f05b61...

🔗 Comprovante: https://www.mercadopago.com.br/sandbox/payments/...
```

## 🔍 Troubleshooting

### ❌ "Erro de conexão"
- Verifique se o servidor está rodando na porta 4004
- Execute: `npx tsx src/server.ts`

### ❌ "Invalid user identification number"
- Normal em ambiente de teste
- Use credenciais de produção para PIX real

### ❌ "Card Token not found"
- Erro específico de cartão (não afeta PIX)
- PIX não precisa de token

## 💳 Cartão de Crédito

A rota `/payment/creditcard` está funcionando, mas precisa de um **token válido**:

```bash
# ❌ NÃO funciona - dados diretos
curl -X POST http://localhost:4004/payment/creditcard \
  -d '{"card_number": "5031433215406351", ...}'

# ✅ Funciona - com token
curl -X POST http://localhost:4004/payment/creditcard \
  -d '{"token": "token_gerado_no_frontend", ...}'
```

### 🔒 Como gerar token:
1. **Frontend**: Use SDK JavaScript do Mercado Pago  
2. **Gere token** com dados do cartão
3. **Envie token** para sua API (válido por 5 min)

**📄 Exemplo completo**: `docs/exemplo-cartao.html`

### 📋 Cartões de teste:
- **Mastercard**: `5031 4332 1540 6351` (CVV: 123)
- **Visa**: `4235 6477 2802 5682` (CVV: 123)  
- **Amex**: `3753 651535 56885` (CVV: 1234)

## 💡 Dicas

- **PIX é instantâneo** no Mercado Pago
- **QR Code** pode ser usado em qualquer app bancário
- **Status "pending"** é normal em ambiente de teste
- **Cartão precisa de token** gerado no frontend
- **Use credenciais de produção** para pagamentos reais

## 🎯 Próximos Passos

1. Configure webhooks para receber notificações
2. Implemente verificação de status
3. Adicione validações de CPF
4. Configure ambiente de produção
5. Implemente frontend para geração de tokens de cartão
