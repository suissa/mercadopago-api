import Fastify from 'fastify';
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import staticFiles from '@fastify/static';
import dotenv from 'dotenv';
import path from 'path';
import { paymentRoutes } from './routes/payment';
import { webhookRoutes } from './routes/webhook';
import { creditCardPatientRoutes } from './routes/creditcard-patient';
import { simplePaymentRoutes as paymentsModuleRoutes } from './modules/payments/routers/simple';
import { connectToPaymentDatabase } from './modules/payments/config/database';

// Carregar variáveis de ambiente
dotenv.config();

const fastify = Fastify({
  logger: {
    level: 'info',
    transport: process.env.NODE_ENV !== 'production' ? {
      target: 'pino-pretty'
    } : undefined
  }
});

async function start() {
  try {
    // Conectar ao MongoDB (para o módulo de pagamentos)
    fastify.log.info('🔌 Conectando ao MongoDB...');
    await connectToPaymentDatabase();
    fastify.log.info('✅ MongoDB conectado com sucesso');

    // Registrar CORS para permitir frontend
    await fastify.register(cors, {
      origin: [
        'http://localhost:3000', 'http://localhost:8080', 
        'http://127.0.0.1:8080', 'http://localhost:4004',
        'https://pagamento.suissa.dev'
      ],
      credentials: true
    });

    // Registrar Swagger
    await fastify.register(swagger, {
      swagger: {
        info: {
          title: 'Mercado Pago Payment API',
          description: 'API para processamento de pagamentos com Mercado Pago',
          version: '1.0.0'
        },
        host: 'localhost:4000',
        schemes: ['http'],
        consumes: ['application/json'],
        produces: ['application/json'],
        tags: [
          { name: 'Payment', description: 'Operações de pagamento (Legacy)' },
          { name: 'Payments', description: 'Módulo de Pagamentos (MongoDB)' },
          { name: 'CreditCard', description: 'Formulários de cartão de crédito com patientId' },
          { name: 'Webhook', description: 'Webhooks do Mercado Pago' },
          { name: 'Health', description: 'Health checks' }
        ]
      }
    });

    // Registrar Swagger UI
    await fastify.register(swaggerUi, {
      routePrefix: '/docs',
      uiConfig: {
        docExpansion: 'full',
        deepLinking: false
      },
      staticCSP: true,
      transformStaticCSP: (header) => header
    });

    // Registrar arquivos estáticos (frontend)
    await fastify.register(staticFiles, {
      root: path.join(__dirname, '..', 'public'),
      prefix: '/interface',
      index: ['index.html', 'favicon.ico']
    });

    await fastify.register(paymentRoutes, { prefix: '/payment' });

    // Registrar rotas de formulários de cartão com patientId
    await fastify.register(creditCardPatientRoutes);

    // Registrar módulo de pagamentos (MongoDB)
    await fastify.register(paymentsModuleRoutes, { prefix: '/api/v1' });

    // await fastify.register(webhookRoutes);

    // Adicionar rota direta para /notifications para compatibilidade com URLs de webhook do Mercado Pago
    await fastify.register(webhookRoutes);

    // Rota de health check
    fastify.get('/health', async (request, reply) => {
      return { status: 'ok', timestamp: new Date().toISOString() };
    });

    // Iniciar servidor
    const port = Number(process.env.PORT) || 4004;
    await fastify.listen({ port, host: '0.0.0.0' });
    
    console.log(`🚀 Servidor rodando em http://localhost:${port}`);
    console.log(`📚 Documentação disponível em http://localhost:${port}/docs`);
    console.log(`💳 API de Pagamentos Legacy: http://localhost:${port}/payment`);
    console.log(`🏦 Módulo de Pagamentos: http://localhost:${port}/api/v1/payments`);
    console.log(`💳 Formulários de Cartão: http://localhost:${port}/credicard/patient`);
    console.log(`🔔 Webhooks: http://localhost:${port}/notifications`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

start();