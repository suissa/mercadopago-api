import { FastifyInstance } from 'fastify';
import {
  createPaymentController,
  getPaymentController,
  listPaymentsController,
  updatePaymentController,
  patchPaymentController
} from '../controllers';

/**
 * Rotas simples do módulo de pagamentos (sem schemas complexos)
 */
export async function simplePaymentRoutes(fastify: FastifyInstance): Promise<void> {
  
  // 1. LISTAR PAGAMENTOS
  fastify.get('/payments', {
    schema: {
      tags: ['Payments'],
      summary: 'Listar pagamentos',
      description: 'Lista pagamentos com filtros opcionais e paginação'
    },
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

  // 3. BUSCAR PAGAMENTO POR ID
  fastify.get('/payments/:id', {
    schema: {
      tags: ['Payments'],
      summary: 'Buscar pagamento por ID',
      description: 'Busca um pagamento por MongoDB _id, mercadoPagoId ou externalReference'
    },
    handler: getPaymentController
  });

  // 4. ATUALIZAR PAGAMENTO COMPLETO
  fastify.put('/payments/:id', {
    schema: {
      tags: ['Payments'],
      summary: 'Atualizar pagamento completo',
      description: 'Substitui completamente os dados do pagamento'
    },
    handler: updatePaymentController
  });

  // 5. ATUALIZAR PAGAMENTO PARCIAL
  fastify.patch('/payments/:id', {
    schema: {
      tags: ['Payments'],
      summary: 'Atualizar pagamento parcial',
      description: 'Atualiza parcialmente os dados do pagamento'
    },
    handler: patchPaymentController
  });

  // 6. HEALTH CHECK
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
