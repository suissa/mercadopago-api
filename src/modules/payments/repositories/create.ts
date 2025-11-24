import { 
  IPaymentDocument 
} from '../interfaces';
import { 
  OperationResult, 
  CreateOptions 
} from '../types';
import { PaymentModel } from '../models';

export async function createPayment(
  data: Partial<IPaymentDocument>, 
  options?: CreateOptions
): Promise<OperationResult<IPaymentDocument>> {
  const startTime = Date.now();
  
  try {
    console.log('🔍 [REPOSITORY CREATE] Dados recebidos:', JSON.stringify(data, null, 2));
    console.log('🔍 [REPOSITORY CREATE] Opções:', JSON.stringify(options, null, 2));
    
    // Validações pré-criação
    if (!data.patientId) {
      console.error('❌ [REPOSITORY CREATE] Erro: ID do paciente é obrigatório');
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'ID do paciente é obrigatório'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'create_payment',
          executionTime: Date.now() - startTime
        }
      };
    }

    if (!data.mercadoPagoData?.id) {
      console.error('❌ [REPOSITORY CREATE] Erro: ID do Mercado Pago é obrigatório');
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'ID do Mercado Pago é obrigatório'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'create_payment',
          executionTime: Date.now() - startTime
        }
      };
    }

    // Verificar se já existe um pagamento com este ID do Mercado Pago
    console.log('🔍 [REPOSITORY CREATE] Verificando se já existe pagamento com ID:', data.mercadoPagoData.id);
    const existingPayment = await PaymentModel.findByMercadoPagoId(data.mercadoPagoData.id);
    console.log('📊 [REPOSITORY CREATE] Pagamento existente encontrado:', existingPayment ? 'SIM' : 'NÃO');
    
    if (existingPayment) {
      return {
        success: false,
        error: {
          code: 'DUPLICATE_PAYMENT',
          message: 'Já existe um pagamento com este ID do Mercado Pago',
          details: {
            existingPaymentId: existingPayment.id,
            mercadoPagoId: data.mercadoPagoData.id
          }
        },
        metadata: {
          timestamp: new Date(),
          operation: 'create_payment',
          executionTime: Date.now() - startTime
        }
      };
    }

    // Preparar dados para criação
    const paymentData: Partial<IPaymentDocument> = {
      ...data,
      syncStatus: options?.autoProcess ? 'synced' : 'pending',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Validação apenas (sem salvar)
    if (options?.validateOnly) {
      const tempPayment = new PaymentModel(paymentData);
      await tempPayment.validate();
      
      return {
        success: true,
        data: tempPayment,
        metadata: {
          timestamp: new Date(),
          operation: 'create_payment_validate_only',
          executionTime: Date.now() - startTime
        }
      };
    }

    // Criar o pagamento
    const payment = await PaymentModel.createPayment(paymentData, options);

    return {
      success: true,
      data: payment,
      metadata: {
        timestamp: new Date(),
        operation: 'create_payment',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    // Tratar diferentes tipos de erro
    let errorCode = 'CREATE_ERROR';
    let errorMessage = error.message;

    if (error.name === 'ValidationError') {
      errorCode = 'VALIDATION_ERROR';
      errorMessage = Object.values(error.errors).map((err: any) => err.message).join(', ');
    } else if (error.code === 11000) {
      errorCode = 'DUPLICATE_ERROR';
      if (error.message.includes('mercadoPagoData.id')) {
        errorMessage = 'Pagamento com este ID do Mercado Pago já existe';
      } else {
        errorMessage = 'Dados duplicados encontrados';
      }
    } else if (error.name === 'CastError') {
      errorCode = 'INVALID_DATA_TYPE';
      errorMessage = `Tipo de dado inválido para o campo ${error.path}: ${error.value}`;
    }

    return {
      success: false,
      error: {
        code: errorCode,
        message: errorMessage,
        details: {
          originalError: error.message,
          errorName: error.name,
          errorCode: error.code,
          path: error.path,
          value: error.value
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'create_payment',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função helper para criação rápida com dados mínimos
export async function createQuickPayment(
  patientId: string,
  mercadoPagoData: any,
  options?: {
    serviceType?: string;
    serviceDescription?: string;
    internalReference?: string;
    notes?: string;
    tags?: string[];
  } & CreateOptions
): Promise<OperationResult<IPaymentDocument>> {
  const paymentData: Partial<IPaymentDocument> = {
    patientId,
    mercadoPagoData,
    serviceType: options?.serviceType,
    serviceDescription: options?.serviceDescription,
    internalReference: options?.internalReference,
    notes: options?.notes,
    tags: options?.tags || [],
    customFields: {}
  };

  return createPayment(paymentData, options);
}

// Função para criar pagamento a partir de webhook
export async function createFromWebhook(
  patientId: string,
  webhookData: any,
  mercadoPagoPaymentData: any
): Promise<OperationResult<IPaymentDocument>> {
  const paymentData: Partial<IPaymentDocument> = {
    patientId,
    mercadoPagoData: mercadoPagoPaymentData,
    syncStatus: 'synced',
    serviceType: 'webhook_created',
    notes: `Criado via webhook - Notification ID: ${webhookData.id}`,
    tags: ['webhook', 'auto_created'],
    customFields: {
      webhookId: webhookData.id,
      webhookAction: webhookData.action,
      webhookDateCreated: webhookData.date_created
    }
  };

  return createPayment(paymentData, { autoProcess: true });
}

// Função para criação em lote
export async function createBatchPayments(
  payments: Partial<IPaymentDocument>[],
  options?: CreateOptions
): Promise<OperationResult<{
  successful: IPaymentDocument[];
  failed: Array<{
    data: Partial<IPaymentDocument>;
    error: string;
  }>;
  summary: {
    total: number;
    successful: number;
    failed: number;
  };
}>> {
  const startTime = Date.now();
  const successful: IPaymentDocument[] = [];
  const failed: Array<{ data: Partial<IPaymentDocument>; error: string }> = [];

  try {
    for (const paymentData of payments) {
      const result = await createPayment(paymentData, options);
      
      if (result.success && result.data) {
        successful.push(result.data);
      } else {
        failed.push({
          data: paymentData,
          error: result.error?.message || 'Erro desconhecido'
        });
      }
    }

    const summary = {
      total: payments.length,
      successful: successful.length,
      failed: failed.length
    };

    return {
      success: true,
      data: {
        successful,
        failed,
        summary
      },
      metadata: {
        timestamp: new Date(),
        operation: 'create_batch_payments',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'BATCH_CREATE_ERROR',
        message: error.message,
        details: {
          successfulCount: successful.length,
          failedCount: failed.length,
          totalCount: payments.length
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'create_batch_payments',
        executionTime: Date.now() - startTime
      }
    };
  }
}

export { };
