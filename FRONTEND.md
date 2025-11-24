# 🌐 Frontend Mercado Pago

Frontend completo integrado com SDK JavaScript oficial do Mercado Pago + nossa API backend.

## 🚀 Como usar

### 1. **Iniciar o servidor:**
```bash
npx tsx src/server.ts
```

### 2. **Acessar o frontend:**
- **URL**: http://localhost:4004
- **API**: http://localhost:4004/docs (Swagger)
- **Health**: http://localhost:4004/health

### 3. **Configurar PUBLIC_KEY:**

Para cartão de crédito funcionar, edite o arquivo `public/index.html` na linha ~20:

```javascript
const PUBLIC_KEY = "TEST-sua-public-key-aqui"; // ⚠️ SUBSTITUA
```

## 💳 Funcionalidades

### ✅ **PIX (Funciona sem PUBLIC_KEY)**
- ✅ Formulário completo
- ✅ Integração direta com API 
- ✅ Exibe QR Code copia-e-cola
- ✅ Link do comprovante
- ✅ Validação de campos

### 🔑 **Cartão de Crédito (Precisa PUBLIC_KEY)**
- ✅ Campos seguros do Mercado Pago
- ✅ Detecção automática de bandeira
- ✅ Validação em tempo real
- ✅ Geração de token seguro
- ✅ Envio para nossa API
- ✅ Suporte a Visa, Master, Amex

## 🎯 Tecnologias

- **[SDK JavaScript oficial](https://github.com/mercadopago/sdk-js)** do Mercado Pago
- **Campos seguros** para cartão (PCI compliance)
- **Fetch API** para comunicação com backend
- **CSS responsivo** mobile-first
- **Validação em tempo real**

## 🔧 Como funciona

### PIX Flow:
```
Frontend → Dados do usuário → API Backend → Mercado Pago → QR Code
```

### Cartão Flow:
```
Frontend → SDK MP → Token seguro → API Backend → Mercado Pago → Aprovação
```

## 📱 Cartões de Teste

### Mastercard
- **Número**: `5031 4332 1540 6351`
- **CVV**: `123`
- **Vencimento**: `11/30`

### Visa  
- **Número**: `4235 6477 2802 5682`
- **CVV**: `123`
- **Vencimento**: `11/30`

### American Express
- **Número**: `3753 651535 56885`
- **CVV**: `1234`
- **Vencimento**: `11/30`

## 🛠️ Estrutura

```
public/
└── index.html          # Frontend completo
src/
├── server.ts           # Servidor com static files
└── routes/payment.ts   # API de pagamentos
```

## 🔒 Segurança

- ✅ **Campos seguros** do Mercado Pago
- ✅ **Tokens temporários** (5 min)
- ✅ **Nunca expõe** dados de cartão
- ✅ **CORS configurado**
- ✅ **HTTPS ready**

## 🎨 Interface

- 📱 **Responsivo** (mobile/desktop)
- 🎯 **UX limpa** e intuitiva
- ⚡ **Feedback visual** em tempo real
- 🔄 **Loading states**
- ✅ **Validação instantânea**

## 💡 Próximos Passos

1. Configure sua PUBLIC_KEY
2. Teste PIX (funciona sem chave)
3. Teste cartões de crédito
4. Customize o design
5. Configure webhook para notificações
6. Deploy em produção com HTTPS

## 🚨 Troubleshooting

### "PUBLIC_KEY não configurada"
- Edite `public/index.html` linha ~20
- Use sua chave de **teste** ou **produção**

### "Erro de conexão com API"
- Verifique se servidor está rodando
- Confirme porta 4004 disponível

### "Card Token not found"
- PUBLIC_KEY incorreta ou ausente
- Token expirado (5 min)
- Dados de cartão inválidos

**Frontend 100% funcional e integrado! 🎉**
