import { 
  IPaymentRepository, 
  IPaymentDocument 
} from '../interfaces';
import { 
  PaymentFilters, 
  PaginatedResult, 
  OperationResult, 
  CreateOptions, 
  UpdateOptions,
  SyncStatus
} from '../types';
import { PaymentModel } from '../models';
import { createPayment } from './create';
import { getPayment } from './get';
import { listPayments } from './list';
import { updatePayment } from './update';

// Implementação do repositório de pagamentos
export class PaymentRepository implements IPaymentRepository {
  private model = PaymentModel;

  // Operações CRUD básicas
  async create(data: Partial<IPaymentDocument>, options?: CreateOptions): Promise<OperationResult<IPaymentDocument>> {
    return createPayment(data, options);
  }

  async get(id: string): Promise<OperationResult<IPaymentDocument>> {
    return getPayment(id);
  }

  async list(filters?: PaymentFilters): Promise<OperationResult<PaginatedResult<IPaymentDocument>>> {
    return listPayments(filters);
  }

  async update(id: string, data: Partial<IPaymentDocument>, options?: UpdateOptions): Promise<OperationResult<IPaymentDocument>> {
    return updatePayment(id, data, options);
  }

  async delete(id: string): Promise<OperationResult<boolean>> {
    try {
      const startTime = Date.now();
      
      const payment = await this.model.findById(id).exec();
      
      if (!payment) {
        return {
          success: false,
          error: {
            code: 'PAYMENT_NOT_FOUND',
            message: 'Pagamento não encontrado'
          },
          metadata: {
            timestamp: new Date(),
            operation: 'delete_payment',
            executionTime: Date.now() - startTime
          }
        };
      }

      // Soft delete - marcar como cancelado ao invés de deletar
      const updatedPayment = await this.model.findByIdAndUpdate(
        id,
        {
          'mercadoPagoData.status': 'cancelled',
          syncStatus: 'pending',
          updatedAt: new Date()
        },
        { new: true }
      ).exec();

      return {
        success: true,
        data: true,
        metadata: {
          timestamp: new Date(),
          operation: 'delete_payment',
          executionTime: Date.now() - startTime
        }
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'DELETE_ERROR',
          message: error.message,
          details: error
        },
        metadata: {
          timestamp: new Date(),
          operation: 'delete_payment'
        }
      };
    }
  }

  // Operações específicas de negócio
  async findByPatient(patientId: string, filters?: PaymentFilters): Promise<OperationResult<IPaymentDocument[]>> {
    try {
      const startTime = Date.now();
      
      const payments = await this.model.findByPatientId(patientId, filters);
      
      return {
        success: true,
        data: payments,
        metadata: {
          timestamp: new Date(),
          operation: 'find_by_patient',
          executionTime: Date.now() - startTime
        }
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'FIND_BY_PATIENT_ERROR',
          message: error.message,
          details: error
        },
        metadata: {
          timestamp: new Date(),
          operation: 'find_by_patient'
        }
      };
    }
  }

  async findByMercadoPagoId(mercadoPagoId: number): Promise<OperationResult<IPaymentDocument>> {
    try {
      const startTime = Date.now();
      
      const payment = await this.model.findByMercadoPagoId(mercadoPagoId);
      
      if (!payment) {
        return {
          success: false,
          error: {
            code: 'PAYMENT_NOT_FOUND',
            message: 'Pagamento não encontrado com este ID do Mercado Pago'
          },
          metadata: {
            timestamp: new Date(),
            operation: 'find_by_mercadopago_id',
            executionTime: Date.now() - startTime
          }
        };
      }

      return {
        success: true,
        data: payment,
        metadata: {
          timestamp: new Date(),
          operation: 'find_by_mercadopago_id',
          executionTime: Date.now() - startTime
        }
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'FIND_BY_MERCADOPAGO_ID_ERROR',
          message: error.message,
          details: error
        },
        metadata: {
          timestamp: new Date(),
          operation: 'find_by_mercadopago_id'
        }
      };
    }
  }

  async findByReference(reference: string): Promise<OperationResult<IPaymentDocument>> {
    try {
      const startTime = Date.now();
      
      const payment = await this.model.findByExternalReference(reference);
      
      if (!payment) {
        return {
          success: false,
          error: {
            code: 'PAYMENT_NOT_FOUND',
            message: 'Pagamento não encontrado com esta referência externa'
          },
          metadata: {
            timestamp: new Date(),
            operation: 'find_by_reference',
            executionTime: Date.now() - startTime
          }
        };
      }

      return {
        success: true,
        data: payment,
        metadata: {
          timestamp: new Date(),
          operation: 'find_by_reference',
          executionTime: Date.now() - startTime
        }
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'FIND_BY_REFERENCE_ERROR',
          message: error.message,
          details: error
        },
        metadata: {
          timestamp: new Date(),
          operation: 'find_by_reference'
        }
      };
    }
  }

  // Operações de sincronização
  async updateSync(id: string, status: SyncStatus, error?: string): Promise<OperationResult<IPaymentDocument>> {
    try {
      const startTime = Date.now();
      
      const payment = await this.model.findById(id).exec();
      
      if (!payment) {
        return {
          success: false,
          error: {
            code: 'PAYMENT_NOT_FOUND',
            message: 'Pagamento não encontrado'
          },
          metadata: {
            timestamp: new Date(),
            operation: 'update_sync',
            executionTime: Date.now() - startTime
          }
        };
      }

      const updatedPayment = await payment.updateSync(status, error);

      return {
        success: true,
        data: updatedPayment,
        metadata: {
          timestamp: new Date(),
          operation: 'update_sync',
          executionTime: Date.now() - startTime
        }
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'UPDATE_SYNC_ERROR',
          message: error.message,
          details: error
        },
        metadata: {
          timestamp: new Date(),
          operation: 'update_sync'
        }
      };
    }
  }

  // Operações de estatísticas
  async getStats(patientId?: string): Promise<OperationResult<any>> {
    try {
      const startTime = Date.now();
      
      const stats = await this.model.getPaymentStats(patientId);
      
      return {
        success: true,
        data: stats,
        metadata: {
          timestamp: new Date(),
          operation: 'get_stats',
          executionTime: Date.now() - startTime
        }
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'GET_STATS_ERROR',
          message: error.message,
          details: error
        },
        metadata: {
          timestamp: new Date(),
          operation: 'get_stats'
        }
      };
    }
  }

  // Métodos de utilidade
  async exists(id: string): Promise<boolean> {
    try {
      const count = await this.model.countDocuments({ _id: id }).exec();
      return count > 0;
    } catch (error) {
      return false;
    }
  }

  async existsByMercadoPagoId(mercadoPagoId: number): Promise<boolean> {
    try {
      const count = await this.model.countDocuments({ 'mercadoPagoData.id': mercadoPagoId }).exec();
      return count > 0;
    } catch (error) {
      return false;
    }
  }

  async count(filters?: PaymentFilters): Promise<number> {
    try {
      const query: any = {};
      
      if (filters?.patientId) {
        query.patientId = filters.patientId;
      }
      
      if (filters?.status) {
        query['mercadoPagoData.status'] = filters.status;
      }
      
      return await this.model.countDocuments(query).exec();
    } catch (error) {
      return 0;
    }
  }
}

// Instância singleton do repositório
export const paymentRepository = new PaymentRepository();

// Exportar funções individuais dos repositórios
export { createPayment } from './create';
export { getPayment } from './get';
export { listPayments } from './list';
export { updatePayment } from './update';

// Exportar funções específicas que estão sendo usadas nos testes
export const patchPayment = updatePayment;
export const updateSyncStatus = (id: string, status: SyncStatus, error?: string) => 
  paymentRepository.updateSync(id, status, error);
export const updateMercadoPagoData = (id: string, data: any) => 
  updatePayment(id, { mercadoPagoData: data });

export { };
