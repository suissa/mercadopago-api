import { FastifyInstance } from 'fastify';
import {
  createPaymentController,
  createMultiplePaymentsController,
  getPaymentController,
  getPaymentByPatientController,
  getPaymentByMercadoPagoIdController,
  listPaymentsController,
  listPaymentsByPatientController,
  updatePaymentController,
  patchPaymentController,
  updateSyncStatusController,
  updateMercadoPagoDataController
} from '../controllers';
import { paymentMiddleware } from './middleware';

/**
 * Registra todas as rotas do módulo de pagamentos
 * 
 * Estrutura das rotas:
 * - GET /payments - Listar pagamentos com filtros
 * - POST /payments - Criar novo pagamento
 * - POST /payments/batch - Criar múltiplos pagamentos
 * - GET /payments/:id - Buscar pagamento por ID
 * - PUT /payments/:id - Atualizar pagamento completo
 * - PATCH /payments/:id - Atualizar pagamento parcial
 * - PATCH /payments/:id/sync - Atualizar status de sincronização
 * - PATCH /payments/:id/mercadopago - Atualizar dados do Mercado Pago
 * - GET /payments/patient/:patientId - Buscar pagamentos por paciente
 * - GET /payments/mercadopago/:mercadoPagoId - Buscar por ID do Mercado Pago
 */
export async function paymentRoutes(fastify: FastifyInstance): Promise<void> {
  
  // Middleware global para todas as rotas de pagamento
  // TODO: Implementar autenticação quando integrar com sistema principal
  // fastify.addHook('preHandler', paymentMiddleware.auth.authenticate);
  fastify.addHook('preHandler', paymentMiddleware.auth.rateLimit);

  // Schemas simplificados para inicialização rápida

  // 1. LISTAR PAGAMENTOS
  fastify.get('/payments', {
    schema: {
      tags: ['Payments'],
      summary: 'Listar pagamentos',
      description: 'Lista pagamentos com filtros opcionais e paginação'
    },
    preHandler: [paymentMiddleware.validate.listQuery],
    handler: listPaymentsController
  });

  // 2. CRIAR PAGAMENTO
  fastify.post('/payments', {
    schema: {
      tags: ['Payments'],
      summary: 'Criar pagamento',
      description: 'Cria um novo registro de pagamento'
    },
    handler: createPaymentController
  });

  // 3. CRIAR MÚLTIPLOS PAGAMENTOS (BATCH)
  fastify.post('/payments/batch', {
    schema: {
      tags: ['Payments'],
      summary: 'Criar múltiplos pagamentos',
      description: 'Cria múltiplos pagamentos em lote (máx: 100)',
      body: {
        type: 'object',
        required: ['payments'],
        properties: {
          payments: {
            type: 'array',
            items: { type: 'object' },
            maxItems: 100
          }
        }
      },
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                created: { type: 'array', items: { $ref: '#/components/schemas/payment' } },
                errors: { type: 'array', items: { type: 'object' } },
                total: { type: 'number' },
                successful: { type: 'number' },
                failed: { type: 'number' }
              }
            },
            message: { type: 'string' },
            executionTime: { type: 'number' }
          }
        },
        207: { 
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                created: { type: 'array', items: { $ref: '#/components/schemas/payment' } },
                errors: { type: 'array', items: { type: 'object' } },
                total: { type: 'number' },
                successful: { type: 'number' },
                failed: { type: 'number' }
              }
            },
            message: { type: 'string' },
            executionTime: { type: 'number' }
          },
          description: 'Multi-Status - Alguns pagamentos criados com sucesso, outros falharam'
        },
        400: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' },
            message: { type: 'string' },
            executionTime: { type: 'number' }
          }
        },
        500: {
          type: 'object', 
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' },
            message: { type: 'string' },
            executionTime: { type: 'number' }
          }
        }
      }
    },
    handler: createMultiplePaymentsController
  });

  // 4. BUSCAR PAGAMENTO POR ID
  fastify.get('/payments/:id', {
    schema: {
      tags: ['Payments'],
      summary: 'Buscar pagamento por ID',
      description: 'Busca um pagamento por MongoDB _id, mercadoPagoId ou externalReference',
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', description: 'ID do pagamento' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { $ref: '#/components/schemas/payment' },
            message: { type: 'string' },
            executionTime: { type: 'number' }
          }
        },
                 400: { type: 'object' },
                 404: { type: 'object' },
                 500: { type: 'object' }
      }
    },
    preHandler: [paymentMiddleware.validate.mongoId],
    handler: getPaymentController
  });

  // 5. ATUALIZAR PAGAMENTO COMPLETO
  fastify.put('/payments/:id', {
    schema: {
      tags: ['Payments'],
      summary: 'Atualizar pagamento completo',
      description: 'Substitui completamente os dados do pagamento',
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', description: 'ID do pagamento' }
        }
      },
      body: { type: 'object' },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { $ref: '#/components/schemas/payment' },
            message: { type: 'string' },
            executionTime: { type: 'number' }
          }
        },
                 400: { type: 'object' },
                 404: { type: 'object' },
                 500: { type: 'object' }
      }
    },
    preHandler: [paymentMiddleware.validate.mongoId],
    handler: updatePaymentController
  });

  // 6. ATUALIZAR PAGAMENTO PARCIAL
  fastify.patch('/payments/:id', {
    schema: {
      tags: ['Payments'],
      summary: 'Atualizar pagamento parcial',
      description: 'Atualiza parcialmente os dados do pagamento',
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', description: 'ID do pagamento' }
        }
      },
      body: {
        type: 'object',
        additionalProperties: true,
        description: 'Campos a serem atualizados'
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { $ref: '#/components/schemas/payment' },
            message: { type: 'string' },
            executionTime: { type: 'number' }
          }
        },
                 400: { type: 'object' },
                 404: { type: 'object' },
                 500: { type: 'object' }
      }
    },
    preHandler: [paymentMiddleware.validate.mongoId],
    handler: patchPaymentController
  });

  // 7. ATUALIZAR STATUS DE SINCRONIZAÇÃO
  fastify.patch('/payments/:id/sync', updateSyncStatusController);

  // 8. ATUALIZAR DADOS DO MERCADO PAGO
  fastify.patch('/payments/:id/mercadopago', updateMercadoPagoDataController);

  // 9. BUSCAR PAGAMENTOS POR PACIENTE
  fastify.get('/payments/patient/:patientId', {
    schema: {
      tags: ['Payments'],
      summary: 'Buscar pagamentos por paciente',
      description: 'Lista todos os pagamentos de um paciente específico',
      params: {
        type: 'object',
        required: ['patientId'],
        properties: {
          patientId: { type: 'string', description: 'ID do paciente' }
        }
      },
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'string' },
          limit: { type: 'string' },
          sortBy: { type: 'string' },
          sortOrder: { type: 'string', enum: ['asc', 'desc'] },
          status: { type: 'string' },
          paymentMethod: { type: 'string' },
          syncStatus: { type: 'string' },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
          minAmount: { type: 'string' },
          maxAmount: { type: 'string' }
        }
      },
      response: {
                 200: { type: 'object' },
                 400: { type: 'object' },
         500: { type: 'object' }
      }
    },
    preHandler: [paymentMiddleware.validate.patientId],
    handler: listPaymentsByPatientController
  });

  // 10. BUSCAR PAGAMENTO POR MERCADO PAGO ID
  fastify.get('/payments/mercadopago/:mercadoPagoId', {
    schema: {
      tags: ['Payments'],
      summary: 'Buscar pagamento por ID do Mercado Pago',
      description: 'Busca um pagamento pelo ID específico do Mercado Pago',
      params: {
        type: 'object',
        required: ['mercadoPagoId'],
        properties: {
          mercadoPagoId: { type: 'string', description: 'ID do pagamento no Mercado Pago' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { $ref: '#/components/schemas/payment' },
            message: { type: 'string' },
            executionTime: { type: 'number' }
          }
        },
                 400: { type: 'object' },
                 404: { type: 'object' },
                 500: { type: 'object' }
      }
    },
    handler: getPaymentByMercadoPagoIdController
  });

  // ROUTE HEALTH CHECK (para debugging)
  fastify.get('/payments/health', {
    schema: {
      tags: ['Health'],
      summary: 'Health check do módulo de pagamentos',
      description: 'Verifica se o módulo está funcionando corretamente'
    },
    handler: async (request, reply) => {
      return {
        success: true,
        message: 'Módulo de pagamentos funcionando',
        timestamp: new Date(),
        version: '1.0.0'
      };
    }
  });
}
