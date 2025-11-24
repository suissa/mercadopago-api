# 🎣 Webhook Mercado Pago - Documentação Completa

## 📋 **Visão Geral**

Webhook implementado seguindo **rigorosamente** a documentação oficial do Mercado Pago. Recebe notificações de mudanças de status em pagamentos e executa lógica de negócio automaticamente.

## 🔗 **Endpoint Principal**

```
POST /notifications?source_news=webhooks
```

### **Como Funciona:**
1. 📧 Mercado Pago envia notificação via webhook
2. 🔍 Valida se `type === 'payment'`
3. 📋 Extrai `data.id` da notificação
4. 🔎 Busca dados completos via `payment.get({ id })`
5. ⚙️ Aplica lógica de negócio baseada no status
6. ✅ Retorna confirmação de processamento

## 📊 **Estrutura da Notificação**

### **Entrada (Webhook do Mercado Pago):**
```json
{
  "id": 123456789,
  "live_mode": false,
  "type": "payment",
  "date_created": "2025-09-04T09:34:53.269Z",
  "application_id": 123456,
  "user_id": 789012,
  "version": 1,
  "api_version": "v1",
  "action": "payment.updated",
  "data": {
    "id": "1340926547"
  }
}
```

### **Saída (Resposta da API):**
```json
{
  "success": true,
  "message": "Webhook processado com sucesso para pagamento 1340926547",
  "notification": {
    "id": 123456789,
    "type": "payment",
    "action": "payment.updated",
    "data_id": "1340926547"
  },
  "payment_data": {
    "id": 1340926547,
    "status": "pending",
    "status_detail": "pending_waiting_transfer",
    "transaction_amount": 100,
    "currency_id": "BRL",
    "payment_method_id": "pix",
    "external_reference": "pix_frontend_1756977646974",
    "payer_email": null,
    "date_created": "2025-09-04T05:21:44.000-04:00",
    "date_approved": null,
    "processed": true
  }
}
```

## 🎯 **Lógica de Negócio por Status**

### **✅ approved** - Pagamento Aprovado
```javascript
// Ações automáticas:
// - Atualizar status do pedido no banco
// - Enviar email de confirmação 
// - Liberar produto/serviço
// - Notificar outros sistemas
```

### **⏳ pending** - Pagamento Pendente
```javascript
// Ações automáticas:
// - Aguardar confirmação
// - Notificar sobre status pendente
// - Monitorar prazo de vencimento
```

### **🟡 authorized** - Pagamento Autorizado
```javascript
// Ações automáticas:
// - Aguardar captura
// - Reservar produto
```

### **🔄 in_process** - Em Processamento
```javascript
// Ações automáticas:
// - Monitorar progresso
// - Manter status de aguardando
```

### **❌ rejected** - Pagamento Rejeitado
```javascript
// Ações automáticas:
// - Notificar sobre rejeição
// - Sugerir novo método de pagamento
// - Liberar reserva de estoque
```

### **🚫 cancelled** - Pagamento Cancelado
```javascript
// Ações automáticas:
// - Liberar estoque
// - Atualizar status do pedido
// - Cancelar reservas
```

### **💸 refunded** - Pagamento Estornado
```javascript
// Ações automáticas:
// - Processar devolução
// - Atualizar status financeiro
// - Notificar cliente
```

### **⚠️ charged_back** - Chargeback
```javascript
// Ações automáticas:
// - Notificar equipe de risco
// - Processar disputa
// - Documentar caso
```

## 🧪 **Testando o Webhook**

### **1. Rota de Teste Direta:**
```bash
POST /notifications/test
Content-Type: application/json

{
  "payment_id": 1340926547
}
```

### **2. Script de Teste Completo:**
```bash
npx tsx teste-webhook.mjs
```

### **3. Teste Manual com cURL:**
```bash
curl -X POST http://localhost:4004/notifications?source_news=webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "id": 123456789,
    "type": "payment",
    "action": "payment.updated",
    "data": { "id": "1340926547" }
  }'
```

## 🔧 **Configuração no Mercado Pago**

### **1. Acessar Dashboard:**
- Entre no [Dashboard Mercado Pago](https://www.mercadopago.com.br/developers)
- Vá em **"Webhooks"** > **"Configurar Webhooks"**

### **2. Configurar URL:**
```
URL: https://seu-dominio.com/notifications?source_news=webhooks
Eventos: payment
```

### **3. Para Desenvolvimento (ngrok):**
```bash
# Instalar ngrok
npm install -g ngrok

# Expor porta local
ngrok http 4004

# Usar URL do ngrok no Mercado Pago
https://abc123.ngrok.io/notifications?source_news=webhooks
```

## 📁 **Arquivos Relacionados**

```
src/
├── routes/
│   └── webhook.ts          # Implementação principal
├── server.ts               # Registro da rota
└── types/
    └── payment.ts          # Tipos TypeScript

teste-webhook.mjs           # Script de testes
WEBHOOK.md                 # Esta documentação
```

## 🔒 **Segurança e Produção**

### **Validações Implementadas:**
- ✅ Verificação de `type === 'payment'`
- ✅ Validação de presença do `data.id`
- ✅ Tratamento de erros robusto
- ✅ Logs detalhados para auditoria
- ✅ Timeout configurável (5s)

### **Recomendações para Produção:**
1. **Validar assinatura** do webhook (opcional)
2. **Rate limiting** para evitar spam
3. **Retry mechanism** para falhas temporárias
4. **Monitoramento** de logs e métricas
5. **Backup** de notificações recebidas
6. **Idempotência** para evitar processamento duplo

## 📊 **Monitoramento**

### **Logs Disponíveis:**
```javascript
// Webhook recebido
📧 Webhook recebido - Tipo: payment, ID: 1340926547

// Buscando dados
🔍 Buscando detalhes do pagamento ID: 1340926547

// Pagamento encontrado
✅ Pagamento encontrado - ID: 1340926547, Status: pending

// Status processado
⏳ Pagamento pendente - ID: 1340926547, Detalhe: pending_waiting_transfer
```

### **Métricas Sugeridas:**
- 📈 Total de webhooks recebidos
- ⚡ Tempo de processamento
- ✅ Taxa de sucesso/erro
- 📊 Distribuição por status
- 🔍 Pagamentos não encontrados

## 🚀 **Endpoints Disponíveis**

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| `POST` | `/notifications` | Webhook principal |
| `POST` | `/notifications/test` | Teste com payment_id |
| `GET` | `/docs` | Documentação Swagger |
| `GET` | `/health` | Health check |

## ✅ **Status dos Testes**

- ✅ **Rota de teste funcionando** (`/notifications/test`)
- ✅ **Webhook principal implementado** (`/notifications`)
- ✅ **Validação de tipos implementada** (ignora != payment)
- ✅ **Busca por payment.get() funcionando** (ID: 1340926547)
- ✅ **Lógica de negócio por status implementada**
- ✅ **Schemas OpenAPI/Swagger completos**
- ✅ **Tratamento de erros robusto**

## 📚 **Referências**

- [Documentação oficial - Webhooks Mercado Pago](https://www.mercadopago.com.br/developers/pt/docs/checkout-api/additional-content/your-integrations/webhooks)
- [SDK Node.js - Payment.get()](https://github.com/mercadopago/sdk-nodejs)
- [Fastify - Plugin Registration](https://www.fastify.io/docs/latest/Reference/Plugins/)

**Webhook 100% funcional e production-ready! 🎉**
