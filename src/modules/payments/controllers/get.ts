import { FastifyRequest, FastifyReply } from 'fastify';
import { getPaymentService } from '../services';
import type { ControllerResponse, ControllerRequestWithId } from './index';

/**
 * Controller para buscar um pagamento por ID
 * 
 * Suporta busca por MongoDB _id, mercadoPagoId ou externalReference
 */
export async function getPaymentController(
  request: FastifyRequest<{ Params: ControllerRequestWithId }>,
  reply: FastifyReply
): Promise<void> {
  const startTime = Date.now();

  try {
    const { id } = request.params;

    if (!id) {
      const response: ControllerResponse = {
        success: false,
        error: 'ID é obrigatório',
        executionTime: Date.now() - startTime
      };
      return reply.status(400).send(response);
    }

    // Buscar pagamento através do service
    const result = await getPaymentService(id);

    if (!result.success) {
      const response: ControllerResponse = {
        success: false,
        error: result.error?.message || 'Erro desconhecido',
        executionTime: Date.now() - startTime
      };
      
      // Se não encontrou, retorna 404; se erro interno, retorna 500
      const statusCode = result.error?.message?.includes('não encontrado') ? 404 : 500;
      return reply.status(statusCode).send(response);
    }

    // Resposta de sucesso
    const response: ControllerResponse = {
      success: true,
      data: result.data,
      message: 'Pagamento encontrado',
      executionTime: Date.now() - startTime
    };

    return reply.status(200).send(response);

  } catch (error: any) {
    request.log.error('Erro no getPaymentController:', error);

    const response: ControllerResponse = {
      success: false,
      error: 'Erro interno do servidor',
      executionTime: Date.now() - startTime
    };

    return reply.status(500).send(response);
  }
}

/**
 * Controller para buscar pagamento por patientId
 * 
 * Retorna o pagamento mais recente do paciente
 */
export async function getPaymentByPatientController(
  request: FastifyRequest<{ Params: { patientId: string } }>,
  reply: FastifyReply
): Promise<void> {
  const startTime = Date.now();

  try {
    const { patientId } = request.params;

    if (!patientId) {
      const response: ControllerResponse = {
        success: false,
        error: 'patientId é obrigatório',
        executionTime: Date.now() - startTime
      };
      return reply.status(400).send(response);
    }

    // Buscar através do service (que usa o repositório)
    const result = await getPaymentService(patientId);

    if (!result.success) {
      const response: ControllerResponse = {
        success: false,
        error: result.error?.message || 'Erro desconhecido',
        executionTime: Date.now() - startTime
      };
      
      const statusCode = result.error?.message?.includes('não encontrado') ? 404 : 500;
      return reply.status(statusCode).send(response);
    }

    const response: ControllerResponse = {
      success: true,
      data: result.data,
      message: 'Pagamento encontrado por patientId',
      executionTime: Date.now() - startTime
    };

    return reply.status(200).send(response);

  } catch (error: any) {
    request.log.error('Erro no getPaymentByPatientController:', error);

    const response: ControllerResponse = {
      success: false,
      error: 'Erro interno do servidor',
      executionTime: Date.now() - startTime
    };

    return reply.status(500).send(response);
  }
}

/**
 * Controller para buscar pagamento por Mercado Pago ID
 */
export async function getPaymentByMercadoPagoIdController(
  request: FastifyRequest<{ Params: { mercadoPagoId: string } }>,
  reply: FastifyReply
): Promise<void> {
  const startTime = Date.now();

  try {
    const { mercadoPagoId } = request.params;

    if (!mercadoPagoId) {
      const response: ControllerResponse = {
        success: false,
        error: 'mercadoPagoId é obrigatório',
        executionTime: Date.now() - startTime
      };
      return reply.status(400).send(response);
    }

    const result = await getPaymentService(mercadoPagoId);

    if (!result.success) {
      const response: ControllerResponse = {
        success: false,
        error: result.error?.message || 'Erro desconhecido',
        executionTime: Date.now() - startTime
      };
      
      const statusCode = result.error?.message?.includes('não encontrado') ? 404 : 500;
      return reply.status(statusCode).send(response);
    }

    const response: ControllerResponse = {
      success: true,
      data: result.data,
      message: 'Pagamento encontrado por Mercado Pago ID',
      executionTime: Date.now() - startTime
    };

    return reply.status(200).send(response);

  } catch (error: any) {
    request.log.error('Erro no getPaymentByMercadoPagoIdController:', error);

    const response: ControllerResponse = {
      success: false,
      error: 'Erro interno do servidor',
      executionTime: Date.now() - startTime
    };

    return reply.status(500).send(response);
  }
}
