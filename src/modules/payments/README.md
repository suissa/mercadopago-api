# Módulo de Pagamentos

Este módulo implementa um sistema completo de gerenciamento de pagamentos integrado com o Mercado Pago, usando MongoDB como banco de dados e seguindo uma arquitetura em camadas.

## 🏗️ Arquitetura

O módulo segue uma arquitetura em camadas bem definida:

```
src/modules/payments/
├── types/           # Definições de tipos TypeScript
├── interfaces/      # Interfaces e contratos
├── schemas/         # Schemas do Mongoose
├── models/          # Models do Mongoose
├── config/          # Configurações (banco de dados)
├── repositories/    # Camada de acesso a dados
├── services/        # Lógica de negócio
├── controllers/     # Controladores HTTP
├── routers/         # Definição de rotas e middleware
├── tests/           # Testes unitários e de integração
└── README.md        # Este arquivo
```

### Camadas

1. **Types & Interfaces**: Definições de tipos TypeScript e contratos
2. **Models & Schemas**: Definição do modelo de dados MongoDB
3. **Repositories**: Acesso direto aos dados (CRUD)
4. **Services**: Lógica de negócio e validações
5. **Controllers**: Handlers HTTP e validação de entrada
6. **Routers**: Definição de rotas e middleware

## 📋 Funcionalidades

### Core Features
- ✅ Criação e gerenciamento de pagamentos
- ✅ Sincronização com dados do Mercado Pago
- ✅ Sistema de status de sincronização
- ✅ Busca por múltiplos critérios
- ✅ Listagem paginada com filtros avançados
- ✅ Operações em lote (batch)
- ✅ Sistema de auditoria e logs

### API Endpoints

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| `GET` | `/payments` | Listar pagamentos com filtros |
| `POST` | `/payments` | Criar novo pagamento |
| `POST` | `/payments/batch` | Criar múltiplos pagamentos |
| `GET` | `/payments/:id` | Buscar pagamento por ID |
| `PUT` | `/payments/:id` | Atualizar pagamento completo |
| `PATCH` | `/payments/:id` | Atualizar pagamento parcial |
| `PATCH` | `/payments/:id/sync` | Atualizar status de sincronização |
| `PATCH` | `/payments/:id/mercadopago` | Atualizar dados do Mercado Pago |
| `GET` | `/payments/patient/:patientId` | Buscar pagamentos por paciente |
| `GET` | `/payments/mercadopago/:mercadoPagoId` | Buscar por ID do Mercado Pago |
| `GET` | `/payments/health` | Health check do módulo |

## 🚀 Uso

### Configuração

1. **Variáveis de Ambiente**:
```env
# MongoDB
MONGODB_URI=mongodb://localhost:27017/your_database

# Mercado Pago (para integração)
MERCADOPAGO_ACCESS_TOKEN=your_access_token
MERCADOPAGO_PUBLIC_KEY=your_public_key
```

2. **Dependências**:
```bash
yarn add mongoose
# ou
npm install mongoose
```

### Integração com Fastify

```typescript
import { FastifyInstance } from 'fastify';
import { paymentRoutes } from './modules/payments/routers/payment';
import { connectDB } from './modules/payments/config/database';

async function setupPaymentModule(fastify: FastifyInstance) {
  // Conectar ao banco de dados
  await connectDB();
  
  // Registrar rotas
  await fastify.register(paymentRoutes, { 
    prefix: '/api/v1' 
  });
}
```

### Exemplos de Uso

#### 1. Criar um Pagamento

```typescript
// POST /api/v1/payments
{
  "patientId": "patient_123",
  "externalReference": "appointment_456",
  "description": "Consulta médica",
  "payerEmail": "paciente@email.com",
  "mercadoPagoData": {
    "id": 1234567890,
    "status": "approved",
    "transaction_amount": 150.00,
    "currency_id": "BRL",
    "payment_method_id": "pix",
    // ... outros dados do MP
  },
  "customFields": {
    "clinicId": "clinic_789",
    "appointmentId": "appt_456"
  },
  "tags": ["consultation", "pix"]
}
```

#### 2. Listar com Filtros

```bash
# Buscar pagamentos de um paciente
GET /api/v1/payments?patientId=patient_123

# Filtrar por status e método
GET /api/v1/payments?status=approved&paymentMethod=pix

# Paginação com ordenação
GET /api/v1/payments?page=1&limit=20&sortBy=createdAt&sortOrder=desc

# Filtros de data e valor
GET /api/v1/payments?startDate=2024-01-01&endDate=2024-12-31&minAmount=50&maxAmount=500
```

#### 3. Atualizar Status de Sincronização

```typescript
// PATCH /api/v1/payments/{id}/sync
{
  "syncStatus": "synced",
  "syncError": null
}
```

## 🗃️ Modelo de Dados

### Schema Principal

```typescript
interface IPayment {
  id: string;                    // MongoDB ObjectId
  patientId: string;             // ID do paciente (sistema externo)
  mercadoPagoId?: number;        // ID único do Mercado Pago
  externalReference?: string;    // Referência externa
  status: PaymentStatus;         // Status do pagamento
  transactionAmount?: number;    // Valor da transação
  currency?: string;             // Moeda (padrão: BRL)
  paymentMethod?: string;        // Método de pagamento
  description?: string;          // Descrição do pagamento
  payerEmail?: string;           // Email do pagador
  
  // Dados completos do Mercado Pago
  mercadoPagoData: MercadoPagoData;
  
  // Sistema de sincronização
  syncStatus: SyncStatus;        // Status de sincronização
  syncLastAttempt?: Date;        // Última tentativa de sync
  syncError?: string;            // Erro de sincronização
  
  // Campos customizáveis
  customFields: Record<string, any>;  // Campos personalizados
  tags: string[];                     // Tags para categorização
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}
```

### Índices do Banco

- `patientId + createdAt` (composto)
- `mercadoPagoData.id` (único)
- `externalReference` (único, sparse)
- `status`
- `syncStatus`

## 🧪 Testes

### Executar Testes

```bash
# Todos os testes
yarn test:payments

# Apenas testes unitários
yarn test:payments:unit

# Apenas testes de integração
yarn test:payments:integration

# Coverage
yarn test:payments:coverage
```

### Estrutura de Testes

```
tests/
├── unit/
│   ├── repositories.test.ts    # Testes dos repositórios
│   ├── services.test.ts        # Testes dos serviços
│   ├── controllers.test.ts     # Testes dos controllers
│   └── models.test.ts          # Testes dos models
├── integration/
│   ├── api.test.ts             # Testes da API completa
│   └── database.test.ts        # Testes de integração DB
└── utils/
    ├── database.ts             # Utilitários de BD para teste
    ├── helpers.ts              # Helpers de teste
    └── mock-data.ts            # Dados de teste
```

## 🔒 Validações e Middleware

### Middleware Disponível

- `validateMongoId`: Valida IDs do MongoDB
- `validatePatientId`: Valida ID de paciente
- `validatePagination`: Valida parâmetros de paginação
- `validateDateRange`: Valida intervalos de data
- `validateAmountRange`: Valida valores monetários
- `authenticate`: Autenticação (placeholder)
- `paymentRateLimit`: Rate limiting
- `logRequest`: Logging de requests

### Validações Automáticas

- Campos obrigatórios
- Formato de IDs
- Valores monetários positivos
- Datas válidas
- Limites de paginação (máx: 100)
- Limites de batch (máx: 100 itens)

## 📊 Filtros de Busca

A API suporta filtros avançados:

| Filtro | Tipo | Descrição |
|--------|------|-----------|
| `patientId` | string | ID do paciente |
| `status` | string | Status do pagamento |
| `paymentMethod` | string | Método de pagamento |
| `mercadoPagoId` | number | ID do Mercado Pago |
| `externalReference` | string | Referência externa |
| `syncStatus` | string | Status de sincronização |
| `startDate` | date | Data inicial (ISO 8601) |
| `endDate` | date | Data final (ISO 8601) |
| `minAmount` | number | Valor mínimo |
| `maxAmount` | number | Valor máximo |
| `search` | string | Busca textual |

### Paginação

| Parâmetro | Padrão | Máximo | Descrição |
|-----------|--------|--------|-----------|
| `page` | 1 | - | Página atual |
| `limit` | 20 | 100 | Itens por página |
| `sortBy` | createdAt | - | Campo para ordenação |
| `sortOrder` | desc | - | Ordem (asc/desc) |

## 🔧 Configuração Avançada

### Conexão com MongoDB

```typescript
import { connectDB, disconnectDB } from './config/database';

// Conectar
await connectDB();

// Desconectar
await disconnectDB();

// A conexão é singleton - múltiplas chamadas retornam a mesma instância
```

### Uso dos Services Diretamente

```typescript
import {
  createPaymentService,
  getPaymentService,
  listPaymentsService,
  updatePaymentService
} from './services';

// Criar pagamento
const result = await createPaymentService(paymentData);

// Buscar pagamento
const payment = await getPaymentService(paymentId);

// Listar com filtros
const list = await listPaymentsService(
  { patientId: 'patient_123' },
  { page: 1, limit: 20 }
);
```

### Uso dos Repositories Diretamente

```typescript
import {
  createPayment,
  getPayment,
  listPayments,
  updatePayment
} from './repositories';

// Acesso direto aos dados (sem validações de negócio)
const payment = await createPayment(data);
```

## 🔄 Sistema de Sincronização

O módulo inclui um sistema de sincronização com o Mercado Pago:

### Status de Sincronização

- `pending`: Aguardando sincronização
- `syncing`: Sincronização em andamento  
- `synced`: Sincronizado com sucesso
- `failed`: Falha na sincronização

### Campos de Controle

- `syncStatus`: Status atual
- `syncLastAttempt`: Última tentativa
- `syncError`: Mensagem de erro (se houver)

## 📈 Performance

### Otimizações Implementadas

- Índices compostos para consultas frequentes
- Paginação eficiente
- Projeção de campos otimizada
- Cache de resultados (preparado)
- Validação em camadas

### Monitoramento

- Logs estruturados
- Métricas de tempo de execução
- Health checks
- Rate limiting

## 🛠️ Desenvolvimento

### Estrutura de Commits

O projeto segue padrão de commits com emojis:

- ✨ `:sparkles:` - Nova funcionalidade
- 🐛 `:bug:` - Correção de bug
- 📝 `:memo:` - Documentação
- ♻️ `:recycle:` - Refatoração
- ✅ `:white_check_mark:` - Testes
- 🔧 `:wrench:` - Configurações

### Extensibilidade

O módulo foi projetado para ser extensível:

- Novas validações via middleware
- Novos campos via `customFields`
- Novos filtros de busca
- Novos endpoints de API
- Integração com outros sistemas de pagamento

## 📚 Referências

- [Mercado Pago API](https://www.mercadopago.com.br/developers/pt/docs)
- [Mongoose Documentation](https://mongoosejs.com/docs/)
- [Fastify Documentation](https://www.fastify.io/docs/latest/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

## 📄 Licença

Este módulo faz parte do sistema principal e segue a mesma licença do projeto.

---

**Módulo desenvolvido com TypeScript + Fastify + MongoDB + Mongoose**

Para dúvidas ou contribuições, consulte a documentação do projeto principal.
