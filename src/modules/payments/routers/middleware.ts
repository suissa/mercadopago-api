import { FastifyRequest, FastifyReply, HookHandlerDoneFunction } from 'fastify';
import type { ControllerResponse } from '../controllers';

/**
 * Middleware para validação de IDs MongoDB
 */
export async function validateMongoId(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
): Promise<void> {
  const { id } = request.params;

  // Validar formato do MongoDB ObjectId (24 caracteres hexadecimais)
  const mongoIdRegex = /^[0-9a-fA-F]{24}$/;
  
  if (!mongoIdRegex.test(id)) {
    // Verificar se pode ser mercadoPagoId (numérico)
    if (!/^\d+$/.test(id)) {
      const response: ControllerResponse = {
        success: false,
        error: 'ID inválido. Deve ser um ObjectId do MongoDB (24 caracteres) ou um ID numérico do Mercado Pago'
      };
      return reply.status(400).send(response);
    }
  }
}

/**
 * Middleware para validação de patientId
 */
export async function validatePatientId(
  request: FastifyRequest<{ Params: { patientId: string } }>,
  reply: FastifyReply
): Promise<void> {
  const { patientId } = request.params;

  if (!patientId || patientId.trim().length === 0) {
    const response: ControllerResponse = {
      success: false,
      error: 'patientId é obrigatório'
    };
    return reply.status(400).send(response);
  }

  // Validar formato do patientId (UUID ou ID personalizado)
  const patientIdRegex = /^[a-zA-Z0-9_-]+$/;
  if (!patientIdRegex.test(patientId)) {
    const response: ControllerResponse = {
      success: false,
      error: 'patientId deve conter apenas letras, números, hífens e underscores'
    };
    return reply.status(400).send(response);
  }
}

/**
 * Middleware para validação de paginação
 */
export async function validatePagination(
  request: FastifyRequest<{ Querystring: { page?: string; limit?: string } }>,
  reply: FastifyReply
): Promise<void> {
  const { page, limit } = request.query;

  if (page) {
    const pageNum = parseInt(page);
    if (isNaN(pageNum) || pageNum < 1) {
      const response: ControllerResponse = {
        success: false,
        error: 'page deve ser um número inteiro maior que 0'
      };
      return reply.status(400).send(response);
    }
  }

  if (limit) {
    const limitNum = parseInt(limit);
    if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
      const response: ControllerResponse = {
        success: false,
        error: 'limit deve ser um número inteiro entre 1 e 100'
      };
      return reply.status(400).send(response);
    }
  }
}

/**
 * Middleware para validação de datas
 */
export async function validateDateRange(
  request: FastifyRequest<{ Querystring: { startDate?: string; endDate?: string } }>,
  reply: FastifyReply
): Promise<void> {
  const { startDate, endDate } = request.query;

  if (startDate) {
    const start = new Date(startDate);
    if (isNaN(start.getTime())) {
      const response: ControllerResponse = {
        success: false,
        error: 'startDate deve ser uma data válida (ISO 8601)'
      };
      return reply.status(400).send(response);
    }
  }

  if (endDate) {
    const end = new Date(endDate);
    if (isNaN(end.getTime())) {
      const response: ControllerResponse = {
        success: false,
        error: 'endDate deve ser uma data válida (ISO 8601)'
      };
      return reply.status(400).send(response);
    }
  }

  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (start > end) {
      const response: ControllerResponse = {
        success: false,
        error: 'startDate deve ser anterior a endDate'
      };
      return reply.status(400).send(response);
    }
  }
}

/**
 * Middleware para validação de valores monetários
 */
export async function validateAmountRange(
  request: FastifyRequest<{ Querystring: { minAmount?: string; maxAmount?: string } }>,
  reply: FastifyReply
): Promise<void> {
  const { minAmount, maxAmount } = request.query;

  if (minAmount) {
    const min = parseFloat(minAmount);
    if (isNaN(min) || min < 0) {
      const response: ControllerResponse = {
        success: false,
        error: 'minAmount deve ser um número positivo'
      };
      return reply.status(400).send(response);
    }
  }

  if (maxAmount) {
    const max = parseFloat(maxAmount);
    if (isNaN(max) || max < 0) {
      const response: ControllerResponse = {
        success: false,
        error: 'maxAmount deve ser um número positivo'
      };
      return reply.status(400).send(response);
    }
  }

  if (minAmount && maxAmount) {
    const min = parseFloat(minAmount);
    const max = parseFloat(maxAmount);
    
    if (min > max) {
      const response: ControllerResponse = {
        success: false,
        error: 'minAmount deve ser menor que maxAmount'
      };
      return reply.status(400).send(response);
    }
  }
}

/**
 * Middleware para logging de requests
 */
export async function logRequest(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const startTime = Date.now();
  
  request.log.info({
    method: request.method,
    url: request.url,
    userAgent: request.headers['user-agent'],
    ip: request.ip,
    startTime
  }, 'Request iniciado - Payments Module');

  // Adicionar hook para logging da resposta no reply
  reply.hijack();
  
  const originalSend = reply.send.bind(reply);
  reply.send = function(payload: any) {
    const executionTime = Date.now() - startTime;
    
    request.log.info({
      method: request.method,
      url: request.url,
      statusCode: reply.statusCode,
      executionTime,
      responseSize: typeof payload === 'string' ? payload.length : JSON.stringify(payload).length
    }, 'Request finalizado - Payments Module');
    
    return originalSend(payload);
  };
}

/**
 * Middleware combinado para validações de listagem
 */
export async function validateListQuery(
  request: FastifyRequest<{ Querystring: any }>,
  reply: FastifyReply
): Promise<void> {
  await validatePagination(request, reply);
  await validateDateRange(request, reply);
  await validateAmountRange(request, reply);
}

/**
 * Middleware para autenticação (placeholder)
 * TODO: Implementar autenticação real baseada no sistema principal
 */
export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  // Por enquanto, apenas verificar se há algum header de autorização
  const authorization = request.headers.authorization;
  
  if (!authorization) {
    const response: ControllerResponse = {
      success: false,
      error: 'Token de autorização necessário'
    };
    return reply.status(401).send(response);
  }

  // TODO: Validar token real
  if (!authorization.startsWith('Bearer ')) {
    const response: ControllerResponse = {
      success: false,
      error: 'Formato de token inválido. Use: Bearer <token>'
    };
    return reply.status(401).send(response);
  }

  // Adicionar informações do usuário ao request (mock)
  (request as any).user = {
    id: 'user-id-placeholder',
    role: 'admin'
  };
}

/**
 * Middleware para rate limiting específico para pagamentos
 * TODO: Implementar rate limiting real com Redis
 */
export async function paymentRateLimit(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  // Placeholder para rate limiting
  // Em produção, usar Redis ou memoria compartilhada
  
  const userIp = request.ip;
  const userAgent = request.headers['user-agent'];
  
  // Log do request para monitoramento
  request.log.info({
    ip: userIp,
    userAgent,
    method: request.method,
    url: request.url
  }, 'Payment API access');
}

// Objeto com todos os middlewares organizados
export const paymentMiddleware = {
  validate: {
    mongoId: validateMongoId,
    patientId: validatePatientId,
    pagination: validatePagination,
    dateRange: validateDateRange,
    amountRange: validateAmountRange,
    listQuery: validateListQuery
  },
  auth: {
    authenticate,
    rateLimit: paymentRateLimit
  },
  logging: {
    logRequest
  }
};
