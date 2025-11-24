import { FastifyRequest, FastifyReply } from 'fastify';
import { createPaymentService } from '../services';
import type { IPayment } from '../interfaces';
import type { ControllerResponse } from './index';

export async function createPaymentController(
  request: FastifyRequest<{ Body: Partial<IPayment> }>,
  reply: FastifyReply
): Promise<void> {
  const startTime = Date.now();

  try {
    const paymentData = request.body;
    
    console.log('🔍 [CREATE PAYMENT] Dados recebidos:', JSON.stringify(paymentData, null, 2));

    if (!paymentData.patientId) {
      console.log('❌ [CREATE PAYMENT] Erro: patientId é obrigatório');
      return reply.status(400).send({
        success: false,
        error: 'patientId é obrigatório',
        executionTime: Date.now() - startTime
      });
    }

    console.log('🚀 [CREATE PAYMENT] Chamando createPaymentService...');
    const result = await createPaymentService(paymentData);
    console.log('📊 [CREATE PAYMENT] Resultado do service:', JSON.stringify(result, null, 2));

    if (!result.success) {
      console.error('❌ [CREATE PAYMENT] Erro no service:', result.error);
      console.error('❌ [CREATE PAYMENT] Stack trace:', result.error?.details);
      return reply.status(400).send({
        success: false,
        error: result.error?.message || 'Erro desconhecido',
        details: result.error?.details,
        executionTime: Date.now() - startTime
      });
    }

    console.log('✅ [CREATE PAYMENT] Pagamento criado com sucesso');
    return reply.status(201).send({
      success: true,
      data: result.data,
      message: 'Pagamento criado com sucesso',
      executionTime: Date.now() - startTime
    });

  } catch (error: any) {
    console.error('💥 [CREATE PAYMENT] Erro inesperado:', error);
    console.error('💥 [CREATE PAYMENT] Stack trace:', error.stack);
    return reply.status(500).send({
      success: false,
      error: 'Erro interno do servidor',
      details: error.message,
      executionTime: Date.now() - startTime
    });
  }
}

export async function createMultiplePaymentsController(
  request: FastifyRequest<{ Body: { payments: Partial<IPayment>[] } }>,
  reply: FastifyReply
): Promise<void> {
  return reply.status(501).send({
    success: false,
    error: 'Não implementado ainda'
  });
}