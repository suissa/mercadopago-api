import { FastifyRequest, FastifyReply } from 'fastify';
import { updatePaymentService } from '../services';
import type { IPayment } from '../interfaces';
import type { ControllerResponse, ControllerRequestWithId } from './index';

export async function updatePaymentController(
  request: FastifyRequest<{ 
    Params: ControllerRequestWithId;
    Body: Partial<IPayment>;
  }>,
  reply: FastifyReply
): Promise<void> {
  const startTime = Date.now();

  try {
    const { id } = request.params;
    const updateData = request.body;

    if (!id) {
      return reply.status(400).send({
        success: false,
        error: 'ID é obrigatório',
        executionTime: Date.now() - startTime
      });
    }

    const result = await updatePaymentService(id, updateData, { 
      method: 'replace',
      validate: true
    });

    if (!result.success) {
      const statusCode = result.error?.message?.includes('não encontrado') ? 404 : 400;
      return reply.status(statusCode).send({
        success: false,
        error: result.error?.message || 'Erro desconhecido',
        executionTime: Date.now() - startTime
      });
    }

    return reply.status(200).send({
      success: true,
      data: result.data,
      message: 'Pagamento atualizado com sucesso',
      executionTime: Date.now() - startTime
    });

  } catch (error: any) {
    return reply.status(500).send({
      success: false,
      error: 'Erro interno do servidor',
      executionTime: Date.now() - startTime
    });
  }
}

export async function patchPaymentController(
  request: FastifyRequest<{ 
    Params: ControllerRequestWithId;
    Body: Record<string, any>;
  }>,
  reply: FastifyReply
): Promise<void> {
  const startTime = Date.now();

  try {
    const { id } = request.params;
    const patchData = request.body;

    if (!id) {
      return reply.status(400).send({
        success: false,
        error: 'ID é obrigatório',
        executionTime: Date.now() - startTime
      });
    }

    const result = await updatePaymentService(id, patchData, { 
      method: 'patch',
      validate: true
    });

    if (!result.success) {
      const statusCode = result.error?.message?.includes('não encontrado') ? 404 : 400;
      return reply.status(statusCode).send({
        success: false,
        error: result.error?.message || 'Erro desconhecido',
        executionTime: Date.now() - startTime
      });
    }

    return reply.status(200).send({
      success: true,
      data: result.data,
      message: 'Pagamento atualizado parcialmente com sucesso',
      executionTime: Date.now() - startTime
    });

  } catch (error: any) {
    return reply.status(500).send({
      success: false,
      error: 'Erro interno do servidor',
      executionTime: Date.now() - startTime
    });
  }
}

export async function updateSyncStatusController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  return reply.status(501).send({
    success: false,
    error: 'Não implementado ainda'
  });
}

export async function updateMercadoPagoDataController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  return reply.status(501).send({
    success: false,
    error: 'Não implementado ainda'
  });
}