import { 
  IPaymentDocument 
} from '../interfaces';
import { 
  OperationResult 
} from '../types';
import { PaymentModel } from '../models';
import mongoose from 'mongoose';

export async function getPayment(id: string): Promise<OperationResult<IPaymentDocument>> {
  const startTime = Date.now();
  
  try {
    // Validar formato do ID
    if (!id || typeof id !== 'string') {
      return {
        success: false,
        error: {
          code: 'INVALID_ID',
          message: 'ID deve ser uma string válida'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'get_payment',
          executionTime: Date.now() - startTime
        }
      };
    }

    // Validar se é um ObjectId válido do MongoDB
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return {
        success: false,
        error: {
          code: 'INVALID_OBJECT_ID',
          message: 'ID não é um ObjectId válido do MongoDB'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'get_payment',
          executionTime: Date.now() - startTime
        }
      };
    }

    // Buscar o pagamento
    const payment = await PaymentModel.findById(id).exec();

    if (!payment) {
      return {
        success: false,
        error: {
          code: 'PAYMENT_NOT_FOUND',
          message: 'Pagamento não encontrado'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'get_payment',
          executionTime: Date.now() - startTime
        }
      };
    }

    return {
      success: true,
      data: payment,
      metadata: {
        timestamp: new Date(),
        operation: 'get_payment',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'GET_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          id: id
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'get_payment',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para buscar por ID do Mercado Pago
export async function getByMercadoPagoId(mercadoPagoId: number): Promise<OperationResult<IPaymentDocument>> {
  const startTime = Date.now();
  
  try {
    if (!mercadoPagoId || typeof mercadoPagoId !== 'number') {
      return {
        success: false,
        error: {
          code: 'INVALID_MERCADOPAGO_ID',
          message: 'ID do Mercado Pago deve ser um número válido'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'get_by_mercadopago_id',
          executionTime: Date.now() - startTime
        }
      };
    }

    const payment = await PaymentModel.findByMercadoPagoId(mercadoPagoId);

    if (!payment) {
      return {
        success: false,
        error: {
          code: 'PAYMENT_NOT_FOUND',
          message: 'Pagamento não encontrado com este ID do Mercado Pago'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'get_by_mercadopago_id',
          executionTime: Date.now() - startTime
        }
      };
    }

    return {
      success: true,
      data: payment,
      metadata: {
        timestamp: new Date(),
        operation: 'get_by_mercadopago_id',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'GET_BY_MERCADOPAGO_ID_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          mercadoPagoId: mercadoPagoId
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'get_by_mercadopago_id',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para buscar por referência externa
export async function getByExternalReference(externalReference: string): Promise<OperationResult<IPaymentDocument>> {
  const startTime = Date.now();
  
  try {
    if (!externalReference || typeof externalReference !== 'string') {
      return {
        success: false,
        error: {
          code: 'INVALID_EXTERNAL_REFERENCE',
          message: 'Referência externa deve ser uma string válida'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'get_by_external_reference',
          executionTime: Date.now() - startTime
        }
      };
    }

    const payment = await PaymentModel.findByExternalReference(externalReference);

    if (!payment) {
      return {
        success: false,
        error: {
          code: 'PAYMENT_NOT_FOUND',
          message: 'Pagamento não encontrado com esta referência externa'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'get_by_external_reference',
          executionTime: Date.now() - startTime
        }
      };
    }

    return {
      success: true,
      data: payment,
      metadata: {
        timestamp: new Date(),
        operation: 'get_by_external_reference',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'GET_BY_EXTERNAL_REFERENCE_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          externalReference: externalReference
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'get_by_external_reference',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para buscar por referência interna
export async function getByInternalReference(internalReference: string): Promise<OperationResult<IPaymentDocument>> {
  const startTime = Date.now();
  
  try {
    if (!internalReference || typeof internalReference !== 'string') {
      return {
        success: false,
        error: {
          code: 'INVALID_INTERNAL_REFERENCE',
          message: 'Referência interna deve ser uma string válida'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'get_by_internal_reference',
          executionTime: Date.now() - startTime
        }
      };
    }

    const payment = await PaymentModel.findOne({ internalReference }).exec();

    if (!payment) {
      return {
        success: false,
        error: {
          code: 'PAYMENT_NOT_FOUND',
          message: 'Pagamento não encontrado com esta referência interna'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'get_by_internal_reference',
          executionTime: Date.now() - startTime
        }
      };
    }

    return {
      success: true,
      data: payment,
      metadata: {
        timestamp: new Date(),
        operation: 'get_by_internal_reference',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'GET_BY_INTERNAL_REFERENCE_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          internalReference: internalReference
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'get_by_internal_reference',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para buscar múltiplos pagamentos por IDs
export async function getMultipleByIds(ids: string[]): Promise<OperationResult<IPaymentDocument[]>> {
  const startTime = Date.now();
  
  try {
    if (!Array.isArray(ids) || ids.length === 0) {
      return {
        success: false,
        error: {
          code: 'INVALID_IDS_ARRAY',
          message: 'IDs deve ser um array não vazio'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'get_multiple_by_ids',
          executionTime: Date.now() - startTime
        }
      };
    }

    // Validar todos os IDs
    const invalidIds = ids.filter(id => !mongoose.Types.ObjectId.isValid(id));
    
    if (invalidIds.length > 0) {
      return {
        success: false,
        error: {
          code: 'INVALID_OBJECT_IDS',
          message: 'Alguns IDs não são ObjectIds válidos do MongoDB',
          details: {
            invalidIds: invalidIds
          }
        },
        metadata: {
          timestamp: new Date(),
          operation: 'get_multiple_by_ids',
          executionTime: Date.now() - startTime
        }
      };
    }

    const payments = await PaymentModel.find({ _id: { $in: ids } }).exec();

    return {
      success: true,
      data: payments,
      metadata: {
        timestamp: new Date(),
        operation: 'get_multiple_by_ids',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'GET_MULTIPLE_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          idsCount: ids?.length || 0
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'get_multiple_by_ids',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para verificar se um pagamento existe
export async function paymentExists(id: string): Promise<OperationResult<boolean>> {
  const startTime = Date.now();
  
  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return {
        success: false,
        error: {
          code: 'INVALID_OBJECT_ID',
          message: 'ID não é um ObjectId válido do MongoDB'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'payment_exists',
          executionTime: Date.now() - startTime
        }
      };
    }

    const count = await PaymentModel.countDocuments({ _id: id }).exec();
    const exists = count > 0;

    return {
      success: true,
      data: exists,
      metadata: {
        timestamp: new Date(),
        operation: 'payment_exists',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'EXISTS_CHECK_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          id: id
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'payment_exists',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para obter detalhes simplificados de um pagamento
export async function getPaymentSummary(id: string): Promise<OperationResult<{
  id: string;
  patientId: string;
  mercadoPagoId: number;
  status: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  createdAt: Date;
  updatedAt: Date;
}>> {
  const result = await getPayment(id);
  
  if (!result.success || !result.data) {
    return result as any;
  }

  const payment = result.data;
  
  const summary = {
    id: payment.id,
    patientId: payment.patientId,
    mercadoPagoId: payment.mercadoPagoData.id,
    status: payment.mercadoPagoData.status,
    amount: payment.mercadoPagoData.transactionAmount,
    currency: payment.mercadoPagoData.currencyId,
    paymentMethod: payment.mercadoPagoData.paymentMethodId || 'unknown',
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt
  };

  return {
    success: true,
    data: summary,
    metadata: result.metadata
  };
}

export { };
