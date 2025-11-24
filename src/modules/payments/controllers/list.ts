import { FastifyRequest, FastifyReply } from 'fastify';
import { listPaymentsService } from '../services';
import type { ControllerResponse, ControllerListQuery } from './index';

export async function listPaymentsController(
  request: FastifyRequest<{ Querystring: ControllerListQuery }>,
  reply: FastifyReply
): Promise<void> {
  const startTime = Date.now();

  try {
    const query = request.query;

    const pagination = {
      page: parseInt(query.page || '1'),
      limit: Math.min(parseInt(query.limit || '20'), 100)
    };

    const filters: any = {
      patientId: query.patientId,
      status: query.status,
      paymentMethod: query.paymentMethod
    };

    const result = await listPaymentsService(filters, pagination);

    if (!result.success) {
      return reply.status(400).send({
        success: false,
        error: result.error?.message || 'Erro desconhecido',
        executionTime: Date.now() - startTime
      });
    }

    const totalPages = Math.ceil((result.data?.total || 0) / pagination.limit);

    return reply.status(200).send({
      success: true,
      data: result.data?.items || [],
      message: `${result.data?.total || 0} pagamentos encontrados`,
      pagination: {
        total: result.data?.total || 0,
        page: pagination.page,
        limit: pagination.limit,
        totalPages
      },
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

export async function listPaymentsByPatientController(
  request: FastifyRequest<{ Params: { patientId: string } }>,
  reply: FastifyReply
): Promise<void> {
  return reply.status(501).send({
    success: false,
    error: 'Não implementado ainda'
  });
}