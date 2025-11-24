import { 
  IPaymentDocument 
} from '../interfaces';
import { 
  PaymentFilters, 
  PaginatedResult, 
  OperationResult,
  PaymentStatus
} from '../types';
import { PaymentModel } from '../models';

export async function listPayments(filters?: PaymentFilters): Promise<OperationResult<PaginatedResult<IPaymentDocument>>> {
  const startTime = Date.now();
  
  try {
    // Usar o método estático do modelo que já implementa paginação
    const result = await PaymentModel.listPaginated(filters);

    return {
      success: true,
      data: result,
      metadata: {
        timestamp: new Date(),
        operation: 'list_payments',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'LIST_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          filters: filters
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'list_payments',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para listar pagamentos por paciente
export async function listByPatient(
  patientId: string, 
  filters?: Omit<PaymentFilters, 'patientId'>
): Promise<OperationResult<IPaymentDocument[]>> {
  const startTime = Date.now();
  
  try {
    if (!patientId || typeof patientId !== 'string') {
      return {
        success: false,
        error: {
          code: 'INVALID_PATIENT_ID',
          message: 'ID do paciente deve ser uma string válida'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'list_by_patient',
          executionTime: Date.now() - startTime
        }
      };
    }

    const payments = await PaymentModel.findByPatientId(patientId, { ...filters, patientId });

    return {
      success: true,
      data: payments,
      metadata: {
        timestamp: new Date(),
        operation: 'list_by_patient',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'LIST_BY_PATIENT_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          patientId: patientId,
          filters: filters
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'list_by_patient',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para listar pagamentos por status
export async function listByStatus(
  status: PaymentStatus,
  filters?: Omit<PaymentFilters, 'status'>
): Promise<OperationResult<IPaymentDocument[]>> {
  const startTime = Date.now();
  
  try {
    const validStatuses: PaymentStatus[] = [
      'pending', 'approved', 'authorized', 'in_process', 
      'rejected', 'cancelled', 'refunded', 'charged_back'
    ];

    if (!validStatuses.includes(status)) {
      return {
        success: false,
        error: {
          code: 'INVALID_STATUS',
          message: `Status deve ser um dos seguintes: ${validStatuses.join(', ')}`
        },
        metadata: {
          timestamp: new Date(),
          operation: 'list_by_status',
          executionTime: Date.now() - startTime
        }
      };
    }

    const payments = await PaymentModel.findByStatus(status);

    // Aplicar filtros adicionais se fornecidos
    let filteredPayments = payments;
    
    if (filters?.patientId) {
      filteredPayments = payments.filter(p => p.patientId === filters.patientId);
    }
    
    if (filters?.paymentMethodId) {
      filteredPayments = filteredPayments.filter(p => p.mercadoPagoData.paymentMethodId === filters.paymentMethodId);
    }
    
    if (filters?.dateFrom || filters?.dateTo) {
      filteredPayments = filteredPayments.filter(p => {
        const paymentDate = new Date(p.createdAt);
        if (filters.dateFrom && paymentDate < filters.dateFrom) return false;
        if (filters.dateTo && paymentDate > filters.dateTo) return false;
        return true;
      });
    }

    // Aplicar ordenação
    if (filters?.sortBy) {
      const sortField = filters.sortBy;
      const sortOrder = filters.sortOrder === 'asc' ? 1 : -1;
      
      filteredPayments.sort((a, b) => {
        let aValue, bValue;
        
        if (sortField === 'createdAt' || sortField === 'updatedAt') {
          aValue = new Date(a[sortField]).getTime();
          bValue = new Date(b[sortField]).getTime();
        } else if (sortField.startsWith('mercadoPagoData.')) {
          const field = sortField.replace('mercadoPagoData.', '');
          aValue = a.mercadoPagoData[field as keyof typeof a.mercadoPagoData];
          bValue = b.mercadoPagoData[field as keyof typeof b.mercadoPagoData];
        } else {
          aValue = a[sortField as keyof typeof a];
          bValue = b[sortField as keyof typeof b];
        }
        
        if (aValue < bValue) return -sortOrder;
        if (aValue > bValue) return sortOrder;
        return 0;
      });
    }

    // Aplicar paginação
    if (filters?.offset !== undefined && filters?.limit !== undefined) {
      const offset = Math.max(0, filters.offset);
      const limit = Math.min(100, Math.max(1, filters.limit));
      filteredPayments = filteredPayments.slice(offset, offset + limit);
    }

    return {
      success: true,
      data: filteredPayments,
      metadata: {
        timestamp: new Date(),
        operation: 'list_by_status',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'LIST_BY_STATUS_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          status: status,
          filters: filters
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'list_by_status',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para listar pagamentos recentes
export async function listRecentPayments(
  limit: number = 10,
  patientId?: string
): Promise<OperationResult<IPaymentDocument[]>> {
  const startTime = Date.now();
  
  try {
    const query: any = {};
    
    if (patientId) {
      query.patientId = patientId;
    }

    const payments = await PaymentModel
      .find(query)
      .sort({ createdAt: -1 })
      .limit(Math.min(100, Math.max(1, limit)))
      .exec();

    return {
      success: true,
      data: payments,
      metadata: {
        timestamp: new Date(),
        operation: 'list_recent_payments',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'LIST_RECENT_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          limit: limit,
          patientId: patientId
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'list_recent_payments',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para listar pagamentos pendentes de sincronização
export async function listPendingSync(limit: number = 50): Promise<OperationResult<IPaymentDocument[]>> {
  const startTime = Date.now();
  
  try {
    const payments = await PaymentModel
      .find({ syncStatus: 'pending' })
      .sort({ syncLastAttempt: 1, createdAt: 1 })
      .limit(Math.min(100, Math.max(1, limit)))
      .exec();

    return {
      success: true,
      data: payments,
      metadata: {
        timestamp: new Date(),
        operation: 'list_pending_sync',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'LIST_PENDING_SYNC_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          limit: limit
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'list_pending_sync',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para busca de texto
export async function searchPayments(
  searchTerm: string,
  filters?: PaymentFilters
): Promise<OperationResult<PaginatedResult<IPaymentDocument>>> {
  const startTime = Date.now();
  
  try {
    if (!searchTerm || typeof searchTerm !== 'string' || searchTerm.trim().length === 0) {
      return {
        success: false,
        error: {
          code: 'INVALID_SEARCH_TERM',
          message: 'Termo de busca deve ser uma string não vazia'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'search_payments',
          executionTime: Date.now() - startTime
        }
      };
    }

    const query: any = {
      $text: { $search: searchTerm.trim() }
    };

    // Aplicar filtros adicionais
    if (filters?.patientId) {
      query.patientId = filters.patientId;
    }
    
    if (filters?.status) {
      query['mercadoPagoData.status'] = filters.status;
    }
    
    if (filters?.paymentMethodId) {
      query['mercadoPagoData.paymentMethodId'] = filters.paymentMethodId;
    }
    
    if (filters?.dateFrom || filters?.dateTo) {
      query.createdAt = {};
      if (filters.dateFrom) {
        query.createdAt.$gte = filters.dateFrom;
      }
      if (filters.dateTo) {
        query.createdAt.$lte = filters.dateTo;
      }
    }

    // Configuração de paginação
    const page = Math.max(1, Math.floor((filters?.offset || 0) / (filters?.limit || 10)) + 1);
    const limit = Math.min(100, Math.max(1, filters?.limit || 10));
    const skip = (page - 1) * limit;

    // Executar consultas
    const [data, total] = await Promise.all([
      PaymentModel.find(query, { score: { $meta: 'textScore' } })
        .sort({ score: { $meta: 'textScore' }, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      PaymentModel.countDocuments(query).exec()
    ]);

    const totalPages = Math.ceil(total / limit);

    const result: PaginatedResult<IPaymentDocument> = {
      data,
      total,
      page,
      limit,
      hasNext: page < totalPages,
      hasPrev: page > 1
    };

    return {
      success: true,
      data: result,
      metadata: {
        timestamp: new Date(),
        operation: 'search_payments',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'SEARCH_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          searchTerm: searchTerm,
          filters: filters
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'search_payments',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para contar total de pagamentos com filtros
export async function countPayments(filters?: PaymentFilters): Promise<OperationResult<number>> {
  const startTime = Date.now();
  
  try {
    const query: any = {};
    
    if (filters?.patientId) {
      query.patientId = filters.patientId;
    }
    
    if (filters?.status) {
      query['mercadoPagoData.status'] = filters.status;
    }
    
    if (filters?.paymentMethodId) {
      query['mercadoPagoData.paymentMethodId'] = filters.paymentMethodId;
    }
    
    if (filters?.dateFrom || filters?.dateTo) {
      query.createdAt = {};
      if (filters.dateFrom) {
        query.createdAt.$gte = filters.dateFrom;
      }
      if (filters.dateTo) {
        query.createdAt.$lte = filters.dateTo;
      }
    }

    const count = await PaymentModel.countDocuments(query).exec();

    return {
      success: true,
      data: count,
      metadata: {
        timestamp: new Date(),
        operation: 'count_payments',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'COUNT_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          filters: filters
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'count_payments',
        executionTime: Date.now() - startTime
      }
    };
  }
}

export { };
