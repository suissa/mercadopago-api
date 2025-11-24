import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { MercadoPagoConfig, Payment } from 'mercadopago';

// Função para obter instância do Payment SDK
function getPaymentInstance() {
  if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
    throw new Error('MERCADOPAGO_ACCESS_TOKEN não configurado no arquivo .env');
  }

  const client = new MercadoPagoConfig({ 
    accessToken: 'TEST-4209958735294737-090208-4faaf7be6c57df4a83838e58a73ea8ca-86142715', //process.env.MERCADOPAGO_ACCESS_TOKEN,
    options: { timeout: 5000 }
  });

  return new Payment(client);
}

// Interface para o corpo da notificação webhook
interface WebhookNotification {
  id: number;
  live_mode: boolean;
  type: string;
  date_created: string;
  application_id: number;
  user_id: number;
  version: number;
  api_version: string;
  action: string;
  data: {
    id: string;
  };
}

// Interface para resposta da API
interface WebhookResponse {
  success: boolean;
  message: string;
  notification?: {
    id: number;
    type: string;
    action: string;
    data_id: string;
  };
  payment_data?: any;
  error?: {
    message: string;
    details?: any;
  };
}

export async function webhookRoutes(fastify: FastifyInstance) {
  // Schema da notificação webhook
  fastify.addSchema({
    $id: 'WebhookNotification',
    type: 'object',
    properties: {
      id: { type: 'number' },
      live_mode: { type: 'boolean' },
      type: { type: 'string' },
      date_created: { type: 'string' },
      application_id: { type: 'number' },
      user_id: { type: 'number' },
      version: { type: 'number' },
      api_version: { type: 'string' },
      action: { type: 'string' },
      data: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        },
        required: ['id']
      }
    },
    required: ['type', 'data']
  });

  // Schema da resposta webhook
  fastify.addSchema({
    $id: 'WebhookResponse',
    type: 'object',
    properties: {
      success: { type: 'boolean' },
      message: { type: 'string' },
      notification: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          type: { type: 'string' },
          action: { type: 'string' },
          data_id: { type: 'string' }
        }
      },
      payment_data: { type: 'object' },
      error: {
        type: 'object',
        properties: {
          message: { type: 'string' },
          details: { type: 'object' }
        }
      }
    },
    required: ['success', 'message']
  });

  // Rota principal do webhook
  fastify.post<{
    Body: WebhookNotification;
    Querystring: { source_news?: string };
    Reply: WebhookResponse;
  }>('/notifications', {
    schema: {
      description: 'Endpoint para receber notificações webhook do Mercado Pago',
      tags: ['Webhook'],
      querystring: {
        type: 'object',
        properties: {
          source_news: { 
            type: 'string',
            description: 'Fonte da notificação (ex: webhooks)'
          }
        }
      },
      body: { $ref: 'WebhookNotification' },
      response: {
        200: { $ref: 'WebhookResponse' },
        400: { $ref: 'WebhookResponse' },
        500: { $ref: 'WebhookResponse' }
      }
    }
  }, async (request: FastifyRequest<{
    Body: WebhookNotification;
    Querystring: { source_news?: string };
  }>, reply: FastifyReply) => {
    
    const { body, query } = request;
    const source = query.source_news;
    
    // Log da notificação recebida
    fastify.log.info({
      webhook_received: {
        source_news: source,
        notification_id: body.id,
        type: body.type,
        action: body.action,
        data_id: body.data?.id,
        live_mode: body.live_mode
      }
    }, `📧 Webhook recebido - Tipo: ${body.type}, ID: ${body.data?.id}`);

    try {
      // Verificar se é notificação de payment
      if (body.type !== 'payment') {
        const response: WebhookResponse = {
          success: true,
          message: `Notificação do tipo '${body.type}' recebida mas não processada (apenas 'payment' é suportado)`,
          notification: {
            id: body.id,
            type: body.type,
            action: body.action || 'unknown',
            data_id: body.data?.id || 'unknown'
          }
        };

        fastify.log.info({
          webhook_skipped: body.type
        }, `⏭️  Webhook ignorado - Tipo não suportado: ${body.type}`);

        return reply.code(200).send(response);
      }

      // Extrair ID do pagamento
      const paymentId = body.data?.id;
      
      if (!paymentId) {
        const response: WebhookResponse = {
          success: false,
          message: 'ID do pagamento não encontrado na notificação',
          error: {
            message: 'Campo data.id ausente ou inválido',
            details: { received_data: body.data }
          }
        };

        fastify.log.error({
          webhook_error: 'missing_payment_id',
          body: body
        }, '❌ Webhook erro - ID do pagamento ausente');

        return reply.code(400).send(response);
      }

      // Buscar dados do pagamento usando SDK
      fastify.log.info({
        payment_search: {
          id: paymentId,
          action: 'searching_payment_details'
        }
      }, `🔍 Buscando detalhes do pagamento ID: ${paymentId}`);

      // Converter string para number se necessário
      const paymentIdNumber = typeof paymentId === 'string' ? parseInt(paymentId, 10) : paymentId;
      
      const payment = getPaymentInstance();
      const paymentData = await payment.get({ id: paymentIdNumber });

      fastify.log.info({
        payment_found: {
          id: paymentData.id,
          status: paymentData.status,
          status_detail: paymentData.status_detail,
          transaction_amount: paymentData.transaction_amount,
          payment_method_id: paymentData.payment_method_id,
          external_reference: paymentData.external_reference
        }
      }, `✅ Pagamento encontrado - ID: ${paymentData.id}, Status: ${paymentData.status}`);

      // Aqui você pode adicionar sua lógica de negócio baseada no status do pagamento
      const shouldProcessPayment = await processPaymentStatus(paymentData, fastify);

      const response: WebhookResponse = {
        success: true,
        message: `Webhook processado com sucesso para pagamento ${paymentData.id}`,
        notification: {
          id: body.id,
          type: body.type,
          action: body.action || 'unknown',
          data_id: paymentId
        },
        payment_data: {
          id: paymentData.id,
          status: paymentData.status,
          status_detail: paymentData.status_detail,
          transaction_amount: paymentData.transaction_amount,
          currency_id: paymentData.currency_id,
          payment_method_id: paymentData.payment_method_id,
          external_reference: paymentData.external_reference,
          payer_email: paymentData.payer?.email,
          date_created: paymentData.date_created,
          date_approved: paymentData.date_approved,
          processed: shouldProcessPayment
        }
      };

      return reply.code(200).send(response);

    } catch (error: any) {
      fastify.log.error({
        webhook_error: {
          message: error.message,
          status: error.status,
          stack: error.stack,
          payment_id: body.data?.id
        }
      }, `❌ Erro ao processar webhook para pagamento ${body.data?.id}`);

      const response: WebhookResponse = {
        success: false,
        message: 'Erro ao processar webhook',
        notification: {
          id: body.id,
          type: body.type,
          action: body.action || 'unknown',
          data_id: body.data?.id || 'unknown'
        },
        error: {
          message: error.message,
          details: {
            status: error.status,
            payment_id: body.data?.id,
            error_type: error.constructor.name
          }
        }
      };

      return reply.code(500).send(response);
    }
  });

  // Rota de teste para webhook (development)
  fastify.post('/notifications/test', {
    schema: {
      description: 'Endpoint para testar processamento de webhook com ID específico',
      tags: ['Webhook'],
      body: {
        type: 'object',
        properties: {
          payment_id: { 
            type: 'number',
            description: 'ID do pagamento para teste'
          }
        },
        required: ['payment_id']
      }
    }
  }, async (request: FastifyRequest<{
    Body: { payment_id: number };
  }>, reply: FastifyReply) => {
    
    const { payment_id } = request.body;

    // Simular notificação webhook
    const simulatedWebhook: WebhookNotification = {
      id: Math.floor(Math.random() * 1000000),
      live_mode: false,
      type: 'payment',
      date_created: new Date().toISOString(),
      application_id: 123456,
      user_id: 789012,
      version: 1,
      api_version: 'v1',
      action: 'payment.updated',
      data: {
        id: payment_id.toString()
      }
    };

    fastify.log.info({
      test_webhook: {
        payment_id: payment_id,
        simulated: true
      }
    }, `🧪 Testando webhook para pagamento ID: ${payment_id}`);

    // Processar como webhook normal
    const originalBody = request.body;
    request.body = simulatedWebhook as any;
    
    // Chamar a lógica do webhook principal
    try {
      const payment = getPaymentInstance();
      const paymentData = await payment.get({ id: payment_id });
      
      const response: WebhookResponse = {
        success: true,
        message: `Teste de webhook concluído para pagamento ${payment_id}`,
        notification: {
          id: simulatedWebhook.id,
          type: simulatedWebhook.type,
          action: simulatedWebhook.action,
          data_id: payment_id.toString()
        },
        payment_data: {
          id: paymentData.id,
          status: paymentData.status,
          status_detail: paymentData.status_detail,
          transaction_amount: paymentData.transaction_amount,
          currency_id: paymentData.currency_id,
          payment_method_id: paymentData.payment_method_id,
          external_reference: paymentData.external_reference,
          payer_email: paymentData.payer?.email,
          date_created: paymentData.date_created,
          date_approved: paymentData.date_approved,
          processed: true
        }
      };

      return reply.code(200).send(response);

    } catch (error: any) {
      const response: WebhookResponse = {
        success: false,
        message: 'Erro no teste de webhook',
        error: {
          message: error.message,
          details: { payment_id, error_type: error.constructor.name }
        }
      };

      return reply.code(500).send(response);
    }
  });
}

// Função para processar lógica de negócio baseada no status do pagamento
async function processPaymentStatus(paymentData: any, fastify: FastifyInstance): Promise<boolean> {
  const { status, status_detail, id, external_reference } = paymentData;

  fastify.log.info({
    payment_processing: {
      id,
      status,
      status_detail,
      external_reference
    }
  }, `🔄 Processando lógica de negócio para pagamento ${id}`);

  // Exemplos de lógica de negócio baseada no status
  switch (status) {
    case 'approved':
      fastify.log.info({
        payment_approved: { id, external_reference }
      }, `💚 Pagamento aprovado - ID: ${id}`);
      
      // Aqui você pode:
      // - Atualizar status do pedido no banco de dados
      // - Enviar email de confirmação
      // - Liberar produto/serviço
      // - Notificar outros sistemas
      
      return true;

    case 'pending':
      fastify.log.info({
        payment_pending: { id, status_detail, external_reference }
      }, `⏳ Pagamento pendente - ID: ${id}, Detalhe: ${status_detail}`);
      
      // Lógica para pagamentos pendentes
      // - Aguardar confirmação
      // - Notificar sobre status pendente
      
      return true;

    case 'authorized':
      fastify.log.info({
        payment_authorized: { id, external_reference }
      }, `🟡 Pagamento autorizado - ID: ${id}`);
      
      // Lógica para pagamentos autorizados
      // - Aguardar captura
      
      return true;

    case 'in_process':
      fastify.log.info({
        payment_in_process: { id, external_reference }
      }, `🔄 Pagamento em processamento - ID: ${id}`);
      
      // Lógica para pagamentos em processamento
      
      return true;

    case 'rejected':
      fastify.log.warn({
        payment_rejected: { id, status_detail, external_reference }
      }, `❌ Pagamento rejeitado - ID: ${id}, Motivo: ${status_detail}`);
      
      // Lógica para pagamentos rejeitados
      // - Notificar sobre rejeição
      // - Sugerir novo método de pagamento
      
      return true;

    case 'cancelled':
      fastify.log.info({
        payment_cancelled: { id, external_reference }
      }, `🚫 Pagamento cancelado - ID: ${id}`);
      
      // Lógica para pagamentos cancelados
      // - Liberar estoque
      // - Atualizar status do pedido
      
      return true;

    case 'refunded':
      fastify.log.info({
        payment_refunded: { id, external_reference }
      }, `💸 Pagamento estornado - ID: ${id}`);
      
      // Lógica para estornos
      // - Processar devolução
      // - Atualizar status
      
      return true;

    case 'charged_back':
      fastify.log.warn({
        payment_chargeback: { id, external_reference }
      }, `⚠️  Chargeback detectado - ID: ${id}`);
      
      // Lógica para chargebacks
      // - Notificar equipe de risco
      // - Processar disputa
      
      return true;

    default:
      fastify.log.warn({
        payment_unknown_status: { id, status, external_reference }
      }, `❓ Status desconhecido - ID: ${id}, Status: ${status}`);
      
      return false;
  }
}
