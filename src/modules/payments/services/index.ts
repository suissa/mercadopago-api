import { 
  IPaymentService, 
  IPaymentDocument 
} from '../interfaces';
import { 
  PaymentFilters, 
  PaginatedResult, 
  OperationResult, 
  CreateOptions, 
  UpdateOptions
} from '../types';
import { paymentRepository } from '../repositories';
import { createPaymentService } from './create';
import { getPaymentService } from './get';
import { listPaymentsService } from './list';
import { updatePaymentService } from './update';
import { MercadoPagoConfig, Payment } from 'mercadopago';

// Implementação do serviço de pagamentos
export class PaymentService implements IPaymentService {
  private repository = paymentRepository;
  private mercadoPagoClient?: Payment;

  constructor() {
    // Configurar cliente do Mercado Pago (apenas se token estiver disponível)
    // if (process.env.MERCADOPAGO_ACCESS_TOKEN) {
      const client = new MercadoPagoConfig({ 
        accessToken: 'TEST-4209958735294737-090208-4faaf7be6c57df4a83838e58a73ea8ca-86142715', // || process.env.MERCADOPAGO_ACCESS_TOKEN,
        options: { timeout: 5000 }
      });

      this.mercadoPagoClient = new Payment(client);
    // }
  }

  // Operações CRUD
  async createPayment(data: Partial<IPaymentDocument>, options?: CreateOptions): Promise<OperationResult<IPaymentDocument>> {
    return createPaymentService(data, options);
  }

  async getPayment(id: string): Promise<OperationResult<IPaymentDocument>> {
    return getPaymentService(id);
  }

  async listPayments(filters?: PaymentFilters): Promise<OperationResult<PaginatedResult<IPaymentDocument>>> {
    const result = await listPaymentsService(filters);
    if (result.success && result.data) {
      return {
        ...result,
        data: {
          data: result.data.items,
          total: result.data.total,
          page: result.data.page,
          limit: result.data.limit,
          hasNext: result.data.page * result.data.limit < result.data.total,
          hasPrev: result.data.page > 1
        }
      };
    }
    return result as any;
  }

  async updatePayment(id: string, data: Partial<IPaymentDocument>, options?: UpdateOptions): Promise<OperationResult<IPaymentDocument>> {
    return updatePaymentService(id, data, options);
  }

  // Operações de negócio
  async processWebhookNotification(mercadoPagoId: number, webhookData: any): Promise<OperationResult<IPaymentDocument>> {
    const startTime = Date.now();
    
    try {
      // Verificar se o pagamento já existe no banco
      const existingResult = await this.repository.findByMercadoPagoId(mercadoPagoId);
      
      // Buscar dados atualizados do Mercado Pago
      const mercadoPagoPayment = await this.mercadoPagoClient?.get({ id: mercadoPagoId });
      
      if (existingResult.success && existingResult.data) {
        // Atualizar pagamento existente
        const updateData = {
          mercadoPagoData: mercadoPagoPayment,
          syncStatus: 'synced' as const,
          syncLastAttempt: new Date(),
          updatedBy: 'webhook_system'
        };

        const updateResult = await this.repository.update(existingResult.data.id, updateData as any);
        
        if (updateResult.success) {
          return {
            success: true,
            data: updateResult.data!,
            metadata: {
              timestamp: new Date(),
              operation: 'process_webhook_update',
              executionTime: Date.now() - startTime
            }
          };
        }
        
        return updateResult;
      } else {
        // Criar novo pagamento (assumindo que temos o patientId em customFields ou similar)
        const patientId = webhookData.external_reference || 'unknown';
        
        const createData = {
          patientId,
          mercadoPagoData: mercadoPagoPayment,
          serviceType: 'webhook_created',
          notes: `Criado via webhook - Notification ID: ${webhookData.id}`,
          tags: ['webhook', 'auto_created'],
          customFields: {
            webhookId: webhookData.id,
            webhookAction: webhookData.action,
            webhookDateCreated: webhookData.date_created
          },
          syncStatus: 'synced' as const,
          createdBy: 'webhook_system'
        };

        return await this.repository.create(createData as any, { autoProcess: true });
      }

    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'WEBHOOK_PROCESSING_ERROR',
          message: error.message,
          details: {
            mercadoPagoId,
            webhookData,
            originalError: error.message
          }
        },
        metadata: {
          timestamp: new Date(),
          operation: 'process_webhook_notification',
          executionTime: Date.now() - startTime
        }
      };
    }
  }

  async syncPaymentWithMercadoPago(paymentId: string): Promise<OperationResult<IPaymentDocument>> {
    const startTime = Date.now();
    
    try {
      // Buscar pagamento no banco
      const paymentResult = await this.repository.get(paymentId);
      
      if (!paymentResult.success || !paymentResult.data) {
        return paymentResult;
      }

      const payment = paymentResult.data;
      const mercadoPagoId = payment.mercadoPagoData.id;

      // Buscar dados atualizados do Mercado Pago
      const mercadoPagoPayment = await this.mercadoPagoClient?.get({ id: mercadoPagoId });
      
      // Atualizar dados no banco
      const updateData = {
        mercadoPagoData: mercadoPagoPayment,
        syncStatus: 'synced' as const,
        syncLastAttempt: new Date()
      };

      const updateResult = await this.repository.update(paymentId, updateData as any);
      
      if (updateResult.success) {
        return {
          success: true,
          data: updateResult.data!,
          metadata: {
            timestamp: new Date(),
            operation: 'sync_payment_with_mercadopago',
            executionTime: Date.now() - startTime
          }
        };
      }
      
      return updateResult;

    } catch (error: any) {
      // Marcar sincronização como falhada
      await this.repository.updateSync(paymentId, 'failed', error.message);
      
      return {
        success: false,
        error: {
          code: 'SYNC_ERROR',
          message: error.message,
          details: {
            paymentId,
            originalError: error.message
          }
        },
        metadata: {
          timestamp: new Date(),
          operation: 'sync_payment_with_mercadopago',
          executionTime: Date.now() - startTime
        }
      };
    }
  }

  async refundPayment(paymentId: string, amount?: number): Promise<OperationResult<any>> {
    const startTime = Date.now();
    
    try {
      // Buscar pagamento no banco
      const paymentResult = await this.repository.get(paymentId);
      
      if (!paymentResult.success || !paymentResult.data) {
        return paymentResult as any;
      }

      const payment = paymentResult.data;
      
      // Verificar se pode ser reembolsado
      if (!payment.canBeRefunded()) {
        return {
          success: false,
          error: {
            code: 'REFUND_NOT_ALLOWED',
            message: 'Pagamento não pode ser reembolsado',
            details: {
              status: payment.mercadoPagoData.status,
              refundableAmount: payment.calculateRefundableAmount()
            }
          },
          metadata: {
            timestamp: new Date(),
            operation: 'refund_payment',
            executionTime: Date.now() - startTime
          }
        };
      }

      const refundAmount = amount || payment.calculateRefundableAmount();
      
      if (refundAmount <= 0 || refundAmount > payment.calculateRefundableAmount()) {
        return {
          success: false,
          error: {
            code: 'INVALID_REFUND_AMOUNT',
            message: 'Valor de reembolso inválido',
            details: {
              requestedAmount: refundAmount,
              maxRefundableAmount: payment.calculateRefundableAmount()
            }
          },
          metadata: {
            timestamp: new Date(),
            operation: 'refund_payment',
            executionTime: Date.now() - startTime
          }
        };
      }

      // Processar reembolso no Mercado Pago
      // Nota: A API de reembolso seria implementada aqui
      // Por enquanto, apenas simular o processo
      
      const refundData = {
        paymentId: payment.mercadoPagoData.id,
        amount: refundAmount,
        reason: 'requested_by_payer'
      };

      // TODO: Implementar chamada real para API de reembolso do Mercado Pago
      // const refundResult = await this.mercadoPagoClient.refund(refundData);
      
      // Atualizar pagamento no banco
      const updateData = {
        'mercadoPagoData.transactionAmountRefunded': 
          (payment.mercadoPagoData.transactionAmountRefunded || 0) + refundAmount,
        syncStatus: 'pending' as const,
        notes: payment.notes 
          ? `${payment.notes}\n[${new Date().toISOString()}] Reembolso de R$ ${refundAmount}`
          : `Reembolso de R$ ${refundAmount}`,
        tags: [...(payment.tags || []), 'refunded']
      };

      await this.repository.update(paymentId, updateData);

      return {
        success: true,
        data: {
          refundAmount,
          refundedAt: new Date(),
          paymentId: payment.mercadoPagoData.id
        },
        metadata: {
          timestamp: new Date(),
          operation: 'refund_payment',
          executionTime: Date.now() - startTime
        }
      };

    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'REFUND_ERROR',
          message: error.message,
          details: {
            paymentId,
            amount,
            originalError: error.message
          }
        },
        metadata: {
          timestamp: new Date(),
          operation: 'refund_payment',
          executionTime: Date.now() - startTime
        }
      };
    }
  }

  // Operações de consulta
  async getPaymentsByPatient(patientId: string, filters?: PaymentFilters): Promise<OperationResult<IPaymentDocument[]>> {
    return this.repository.findByPatient(patientId, filters);
  }

  async getPaymentByMercadoPagoId(mercadoPagoId: number): Promise<OperationResult<IPaymentDocument>> {
    return this.repository.findByMercadoPagoId(mercadoPagoId);
  }

  async getPaymentByReference(reference: string): Promise<OperationResult<IPaymentDocument>> {
    return this.repository.findByReference(reference);
  }

  // Operações de relatório
  async getPaymentStatistics(patientId?: string): Promise<OperationResult<any>> {
    return this.repository.getStats(patientId);
  }

  async getPaymentHistory(patientId: string): Promise<OperationResult<any>> {
    const startTime = Date.now();
    
    try {
      const paymentsResult = await this.repository.findByPatient(patientId, {
        sortBy: 'createdAt',
        sortOrder: 'desc'
      });

      if (!paymentsResult.success) {
        return paymentsResult as any;
      }

      const payments = paymentsResult.data || [];
      
      const history = {
        patientId,
        totalPayments: payments.length,
        totalAmount: payments.reduce((sum, p) => sum + p.mercadoPagoData.transactionAmount, 0),
        totalRefunded: payments.reduce((sum, p) => sum + (p.mercadoPagoData.transactionAmountRefunded || 0), 0),
        statusBreakdown: payments.reduce((acc, p) => {
          const status = p.mercadoPagoData.status;
          acc[status] = (acc[status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        methodBreakdown: payments.reduce((acc, p) => {
          const method = p.mercadoPagoData.paymentMethodId || 'unknown';
          acc[method] = (acc[method] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        recentPayments: payments.slice(0, 10),
        timeline: payments.map(p => ({
          id: p.id,
          mercadoPagoId: p.mercadoPagoData.id,
          amount: p.mercadoPagoData.transactionAmount,
          status: p.mercadoPagoData.status,
          method: p.mercadoPagoData.paymentMethodId,
          createdAt: p.createdAt,
          description: p.mercadoPagoData.description || p.serviceDescription
        }))
      };

      return {
        success: true,
        data: history,
        metadata: {
          timestamp: new Date(),
          operation: 'get_payment_history',
          executionTime: Date.now() - startTime
        }
      };

    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'HISTORY_ERROR',
          message: error.message,
          details: {
            patientId,
            originalError: error.message
          }
        },
        metadata: {
          timestamp: new Date(),
          operation: 'get_payment_history',
          executionTime: Date.now() - startTime
        }
      };
    }
  }

  // Operações de validação
  async validatePaymentData(data: Partial<IPaymentDocument>): Promise<OperationResult<boolean>> {
    const startTime = Date.now();
    
    try {
      // Validações básicas
      if (!data.patientId) {
        return {
          success: false,
          data: false,
          error: {
            code: 'MISSING_PATIENT_ID',
            message: 'ID do paciente é obrigatório'
          },
          metadata: {
            timestamp: new Date(),
            operation: 'validate_payment_data',
            executionTime: Date.now() - startTime
          }
        };
      }

      if (!data.mercadoPagoData?.id) {
        return {
          success: false,
          data: false,
          error: {
            code: 'MISSING_MERCADOPAGO_ID',
            message: 'ID do Mercado Pago é obrigatório'
          },
          metadata: {
            timestamp: new Date(),
            operation: 'validate_payment_data',
            executionTime: Date.now() - startTime
          }
        };
      }

      if (!data.mercadoPagoData.transactionAmount || data.mercadoPagoData.transactionAmount <= 0) {
        return {
          success: false,
          data: false,
          error: {
            code: 'INVALID_AMOUNT',
            message: 'Valor da transação deve ser maior que zero'
          },
          metadata: {
            timestamp: new Date(),
            operation: 'validate_payment_data',
            executionTime: Date.now() - startTime
          }
        };
      }

      // Usar validação do repositório
      return this.repository.create(data, { validateOnly: true }).then(result => ({
        success: result.success,
        data: result.success,
        error: result.error,
        metadata: {
          timestamp: new Date(),
          operation: 'validate_payment_data',
          executionTime: Date.now() - startTime
        }
      }));

    } catch (error: any) {
      return {
        success: false,
        data: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: error.message,
          details: {
            originalError: error.message
          }
        },
        metadata: {
          timestamp: new Date(),
          operation: 'validate_payment_data',
          executionTime: Date.now() - startTime
        }
      };
    }
  }

  // Métodos de utilidade
  async syncAllPendingPayments(): Promise<OperationResult<{
    processed: number;
    successful: number;
    failed: number;
    errors: string[];
  }>> {
    const startTime = Date.now();
    
    try {
      // Buscar pagamentos pendentes de sincronização
      const listResult = await this.repository.list({
        limit: 50,
        offset: 0
      });

      if (!listResult.success) {
        return listResult as any;
      }

      const pendingPayments = listResult.data?.data.filter(p => p.syncStatus === 'pending') || [];
      
      let successful = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const payment of pendingPayments) {
        const syncResult = await this.syncPaymentWithMercadoPago(payment.id);
        
        if (syncResult.success) {
          successful++;
        } else {
          failed++;
          errors.push(`${payment.id}: ${syncResult.error?.message}`);
        }
      }

      return {
        success: true,
        data: {
          processed: pendingPayments.length,
          successful,
          failed,
          errors
        },
        metadata: {
          timestamp: new Date(),
          operation: 'sync_all_pending_payments',
          executionTime: Date.now() - startTime
        }
      };

    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'SYNC_ALL_ERROR',
          message: error.message,
          details: {
            originalError: error.message
          }
        },
        metadata: {
          timestamp: new Date(),
          operation: 'sync_all_pending_payments',
          executionTime: Date.now() - startTime
        }
      };
    }
  }
}

// Instância singleton do serviço (lazy loading)
let paymentServiceInstance: PaymentService | null = null;

export function getPaymentServiceSingleton(): PaymentService {
  if (!paymentServiceInstance) {
    paymentServiceInstance = new PaymentService();
  }
  return paymentServiceInstance;
}

// Exportar todas as funções dos services individuais
export { createPaymentService, createPaymentFromWebhook } from './create';
export { getPaymentService } from './get';
export { listPaymentsService } from './list';
export { updatePaymentService } from './update';
