# 🚀 Mercado Pago Payment API

API para processamento de pagamentos PIX e cartão de crédito usando o SDK oficial do Mercado Pago v2.8.0 com Fastify.

## 📋 Funcionalidades

- ✅ **Pagamento PIX**: Criação de pagamentos instantâneos via PIX
- ✅ **Pagamento Cartão**: Processamento de pagamentos com cartão de crédito
- ✅ **Documentação Swagger**: Interface interativa para testes
- ✅ **Validação de Dados**: Schemas rigorosos para validação de entrada
- ✅ **Testes Automatizados**: Script de teste completo com relatórios HTML
- ✅ **TypeScript**: Tipagem completa para maior segurança
- ✅ **Logs Estruturados**: Sistema de logs para monitoramento

## 🛠️ Tecnologias

- **Node.js** (16+)
- **TypeScript**
- **Fastify** (Framework web)
- **Mercado Pago SDK** v2.8.0
- **Swagger/OpenAPI** (Documentação)

## 📦 Instalação

1. **Clone o repositório**:
```bash
git clone <repository-url>
cd mercadopago-agent
```

2. **Instale as dependências**:
```bash
yarn install
```

3. **Configure as variáveis de ambiente**:
```bash
cp env.example .env
```

4. **Edite o arquivo `.env`** com suas credenciais do Mercado Pago:
```env
MERCADOPAGO_ACCESS_TOKEN=seu_access_token_aqui
MERCADOPAGO_PUBLIC_KEY=sua_public_key_aqui
PORT=4004
NODE_ENV=development
```

## 🚀 Como usar

### Iniciando o servidor

```bash
# Modo desenvolvimento (com hot reload)
yarn dev

# Modo produção
yarn build
yarn start
```

O servidor estará disponível em `http://localhost:4004`

### 📚 Documentação

Acesse a documentação interativa Swagger em:
- **Swagger UI**: `http://localhost:4004/docs`
- **OpenAPI JSON**: `http://localhost:4004/docs/json`

## 🔗 Endpoints

### Health Check
```http
GET /health
```

### Pagamento PIX
```http
POST /payment/pix
Content-Type: application/json

{
  "transaction_amount": 100.00,
  "description": "Pagamento de teste PIX",
  "payer": {
    "email": "test@example.com",
    "first_name": "João",
    "last_name": "Silva",
    "identification": {
      "type": "CPF",
      "number": "12345678901"
    }
  },
  "external_reference": "ORDER_001",
  "notification_url": "https://webhook.site/your-webhook-url"
}
```

### Pagamento Cartão de Crédito
```http
POST /payment/creditcard
Content-Type: application/json

{
  "transaction_amount": 150.00,
  "token": "ae4e50b2a8f3h6d4f1c2d4f8a9b0c1d2",
  "description": "Pagamento de teste cartão",
  "installments": 1,
  "payment_method_id": "visa",
  "issuer_id": "25",
  "payer": {
    "email": "test@example.com",
    "identification": {
      "type": "CPF",
      "number": "12345678901"
    }
  },
  "external_reference": "ORDER_002",
  "notification_url": "https://webhook.site/your-webhook-url"
}
```

## 🧪 Testes

### Executar testes automatizados

```bash
yarn test
```

O script de teste irá:
1. Verificar a saúde da API
2. Testar pagamento PIX
3. Testar pagamento cartão de crédito
4. Gerar relatório HTML detalhado

### Exemplo de uso com cURL

**Teste PIX**:
```bash
curl -X POST http://localhost:4004/payment/pix \\
  -H "Content-Type: application/json" \\
  -d '{
    "transaction_amount": 100.00,
    "description": "Teste PIX via cURL",
    "payer": {
      "email": "test@example.com",
      "first_name": "João",
      "last_name": "Silva"
    }
  }'
```

**Teste Cartão**:
```bash
curl -X POST http://localhost:4004/payment/creditcard \\
  -H "Content-Type: application/json" \\
  -d '{
    "transaction_amount": 150.00,
    "token": "seu_token_cartao",
    "description": "Teste Cartão via cURL",
    "installments": 1,
    "payment_method_id": "visa",
    "payer": {
      "email": "test@example.com"
    }
  }'
```

## 📝 Estrutura do Projeto

```
mercadopago-agent/
├── src/
│   ├── routes/
│   │   └── payment.ts          # Rotas de pagamento
│   ├── types/
│   │   └── payment.ts          # Tipos TypeScript
│   ├── test/
│   │   └── payment-test.ts     # Script de testes
│   └── server.ts               # Servidor principal
├── docs/
│   ├── openapi.json           # Especificação OpenAPI
│   └── test-report-*.html     # Relatórios de teste
├── package.json
├── tsconfig.json
├── .env                       # Variáveis de ambiente
├── .gitignore
└── README.md
```

## 🔐 Credenciais do Mercado Pago

Para obter suas credenciais:

1. Acesse [developers.mercadopago.com](https://developers.mercadopago.com/)
2. Faça login na sua conta
3. Vá em "Credenciais"
4. Copie o `Access Token` (para produção ou teste)

### Ambientes

- **Teste**: Use credenciais de teste para desenvolvimento
- **Produção**: Use credenciais de produção apenas quando a aplicação estiver pronta

## 📊 Relatórios

Os testes geram relatórios HTML detalhados com:
- ✅ Status de cada teste
- ⏱️ Tempo de resposta
- 📈 Taxa de sucesso
- 🔍 Detalhes de erros
- 📱 Design responsivo

## 🐛 Tratamento de Erros

A API retorna erros estruturados:

```json
{
  "success": false,
  "error": {
    "message": "Descrição do erro",
    "error": "TipoDoErro",
    "status": 400,
    "cause": [
      {
        "code": "código_erro",
        "description": "Descrição detalhada",
        "data": "dados_adicionais"
      }
    ]
  }
}
```

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/nova-feature`)
3. Commit suas mudanças (`git commit -m '✨ :sparkles: Adiciona nova feature'`)
4. Push para a branch (`git push origin feature/nova-feature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para detalhes.

## 🆘 Suporte

- **Documentação Mercado Pago**: [developers.mercadopago.com](https://developers.mercadopago.com/)
- **SDK Node.js**: [github.com/mercadopago/sdk-nodejs](https://github.com/mercadopago/sdk-nodejs)

## 📈 Status da API

Verifique se a API está funcionando:
```bash
curl http://localhost:4004/health
```

Resposta esperada:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

## TODO

= [ ] MCPficar