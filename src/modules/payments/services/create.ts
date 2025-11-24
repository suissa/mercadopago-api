import { 
  IPaymentDocument 
} from '../interfaces';
import { 
  OperationResult, 
  CreateOptions 
} from '../types';
import { createPayment, getPayment } from '../repositories';

export async function createPaymentService(
  data: Partial<IPaymentDocument>, 
  options?: CreateOptions
): Promise<OperationResult<IPaymentDocument>> {
  const startTime = Date.now();
  
  try {
    console.log('🔍 [SERVICE CREATE] Dados recebidos:', JSON.stringify(data, null, 2));
    console.log('🔍 [SERVICE CREATE] Opções:', JSON.stringify(options, null, 2));
    
    // Validações de negócio adicionais
    console.log('🔍 [SERVICE CREATE] Validando regras de negócio...');
    const validationResult = await validateBusinessRules(data);
    console.log('📊 [SERVICE CREATE] Resultado da validação:', JSON.stringify(validationResult, null, 2));
    
    if (!validationResult.success) {
      console.error('❌ [SERVICE CREATE] Erro na validação:', validationResult.error);
      return {
        success: false,
        error: validationResult.error,
        metadata: {
          timestamp: new Date(),
          operation: 'create_payment_service',
          executionTime: Date.now() - startTime
        }
      };
    }

    // Enriquecer dados antes de criar
    console.log('🔍 [SERVICE CREATE] Enriquecendo dados...');
    const enrichedData = await enrichPaymentData(data);
    console.log('📊 [SERVICE CREATE] Dados enriquecidos:', JSON.stringify(enrichedData, null, 2));
    
    // Criar no repositório
    console.log('🚀 [SERVICE CREATE] Chamando createPayment repository...');
    const createResult = await createPayment(enrichedData, options);
    console.log('📊 [SERVICE CREATE] Resultado do repository:', JSON.stringify(createResult, null, 2));
    
    if (createResult.success && createResult.data) {
      // Log de auditoria
      await logPaymentCreation(createResult.data);
      
      // Processos pós-criação se não for apenas validação
      if (!options?.validateOnly) {
        await postCreationProcesses(createResult.data);
      }
    }
    
    return {
      success: createResult.success,
      data: createResult.data,
      error: createResult.error,
      metadata: {
        timestamp: new Date(),
        operation: 'create_payment_service',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'CREATE_SERVICE_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'create_payment_service',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para validar regras de negócio
async function validateBusinessRules(data: Partial<IPaymentDocument>): Promise<OperationResult<boolean>> {
  try {
    // Validar se patientId existe (poderia fazer uma consulta ao PostgreSQL aqui)
    if (!data.patientId || data.patientId.trim().length === 0) {
      return {
        success: false,
        error: {
          code: 'INVALID_PATIENT_ID',
          message: 'ID do paciente é obrigatório e não pode estar vazio'
        }
      };
    }

    // Validar formato do patientId
    if (!/^[a-zA-Z0-9-_]+$/.test(data.patientId)) {
      return {
        success: false,
        error: {
          code: 'INVALID_PATIENT_ID_FORMAT',
          message: 'ID do paciente deve conter apenas letras, números, hífens e underscores'
        }
      };
    }

    // Validar dados do Mercado Pago
    if (!data.mercadoPagoData) {
      return {
        success: false,
        error: {
          code: 'MISSING_MERCADOPAGO_DATA',
          message: 'Dados do Mercado Pago são obrigatórios'
        }
      };
    }

    if (!data.mercadoPagoData.id) {
      return {
        success: false,
        error: {
          code: 'MISSING_MERCADOPAGO_ID',
          message: 'ID do Mercado Pago é obrigatório'
        }
      };
    }

    // Validar valor da transação
    if (!data.mercadoPagoData.transactionAmount || data.mercadoPagoData.transactionAmount <= 0) {
      return {
        success: false,
        error: {
          code: 'INVALID_TRANSACTION_AMOUNT',
          message: 'Valor da transação deve ser maior que zero'
        }
      };
    }

    // Validar valor máximo (R$ 50.000,00)
    if (data.mercadoPagoData.transactionAmount > 50000) {
      return {
        success: false,
        error: {
          code: 'AMOUNT_EXCEEDS_LIMIT',
          message: 'Valor da transação não pode exceder R$ 50.000,00'
        }
      };
    }

    // Validar status
    const validStatuses = ['pending', 'approved', 'authorized', 'in_process', 'rejected', 'cancelled', 'refunded', 'charged_back'];
    if (data.mercadoPagoData.status && !validStatuses.includes(data.mercadoPagoData.status)) {
      return {
        success: false,
        error: {
          code: 'INVALID_STATUS',
          message: `Status deve ser um dos seguintes: ${validStatuses.join(', ')}`
        }
      };
    }

    // Validar email do pagador
    if (data.mercadoPagoData.payer?.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(data.mercadoPagoData.payer.email)) {
        return {
          success: false,
          error: {
            code: 'INVALID_PAYER_EMAIL',
            message: 'Email do pagador inválido'
          }
        };
      }
    }

    // Verificar duplicação por ID do Mercado Pago
    const existingPayment = await getPayment(data.mercadoPagoData.id.toString());
    if (existingPayment.success && existingPayment.data) {
      return {
        success: false,
        error: {
          code: 'DUPLICATE_MERCADOPAGO_ID',
          message: 'Já existe um pagamento com este ID do Mercado Pago',
          details: {
            existingPaymentId: existingPayment.data.id,
            mercadoPagoId: data.mercadoPagoData.id
          }
        }
      };
    }

    return {
      success: true,
      data: true
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: error.message,
        details: {
          originalError: error.message
        }
      }
    };
  }
}

// Função para enriquecer dados do pagamento
async function enrichPaymentData(data: Partial<IPaymentDocument>): Promise<Partial<IPaymentDocument>> {
  const enrichedData = { ...data };

  // Adicionar timestamp de criação se não existir
  if (!enrichedData.createdAt) {
    enrichedData.createdAt = new Date();
  }

  // Definir status de sincronização padrão
  if (!enrichedData.syncStatus) {
    enrichedData.syncStatus = 'pending';
  }

  // Gerar referência interna se não fornecida
  if (!enrichedData.internalReference && enrichedData.mercadoPagoData?.id) {
    enrichedData.internalReference = `PAY_${enrichedData.patientId}_${enrichedData.mercadoPagoData.id}`;
  }

  // Adicionar tags padrão
  const defaultTags = ['created_via_api'];
  if (enrichedData.mercadoPagoData?.paymentMethodId) {
    defaultTags.push(enrichedData.mercadoPagoData.paymentMethodId);
  }
  
  enrichedData.tags = [...new Set([...(enrichedData.tags || []), ...defaultTags])];

  // Enriquecer customFields com metadata
  if (!enrichedData.customFields) {
    enrichedData.customFields = {};
  }

  enrichedData.customFields = {
    ...enrichedData.customFields,
    createdVia: 'api_service',
    createdAt: new Date().toISOString(),
    version: '1.0'
  };

  // Definir descrição padrão se não fornecida
  if (!enrichedData.serviceDescription && enrichedData.mercadoPagoData?.description) {
    enrichedData.serviceDescription = enrichedData.mercadoPagoData.description;
  }

  // Normalizar dados do Mercado Pago
  if (enrichedData.mercadoPagoData) {
    // Garantir que currencyId seja BRL se não especificado
    if (!enrichedData.mercadoPagoData.currencyId) {
      enrichedData.mercadoPagoData.currencyId = 'BRL';
    }

    // Definir liveMode padrão
    if (enrichedData.mercadoPagoData.liveMode === undefined) {
      enrichedData.mercadoPagoData.liveMode = process.env.NODE_ENV === 'production';
    }

    // Garantir que installments seja pelo menos 1
    if (!enrichedData.mercadoPagoData.installments || enrichedData.mercadoPagoData.installments < 1) {
      enrichedData.mercadoPagoData.installments = 1;
    }

    // Normalizar valores numéricos
    if (enrichedData.mercadoPagoData.transactionAmountRefunded === undefined) {
      enrichedData.mercadoPagoData.transactionAmountRefunded = 0;
    }

    if (enrichedData.mercadoPagoData.couponAmount === undefined) {
      enrichedData.mercadoPagoData.couponAmount = 0;
    }
  }

  return enrichedData;
}

// Função para log de auditoria
async function logPaymentCreation(payment: IPaymentDocument): Promise<void> {
  try {
    const logEntry = {
      action: 'payment_created',
      paymentId: payment.id,
      patientId: payment.patientId,
      mercadoPagoId: payment.mercadoPagoData.id,
      amount: payment.mercadoPagoData.transactionAmount,
      currency: payment.mercadoPagoData.currencyId,
      paymentMethod: payment.mercadoPagoData.paymentMethodId,
      status: payment.mercadoPagoData.status,
      timestamp: new Date(),
      createdBy: payment.createdBy || 'system'
    };

    // Aqui você pode implementar o log em arquivo, banco de dados, ou serviço de auditoria
    console.log('PAYMENT_CREATED:', JSON.stringify(logEntry, null, 2));
    
    // Exemplo de integração com sistema de auditoria
    // await auditService.log(logEntry);
    
  } catch (error) {
    console.error('Erro ao registrar log de criação de pagamento:', error);
    // Não falhar a operação por causa do log
  }
}

// Função para processos pós-criação
async function postCreationProcesses(payment: IPaymentDocument): Promise<void> {
  try {
    // 1. Notificar outros sistemas (exemplo: sistema de estoque, CRM, etc.)
    await notifyExternalSystems(payment);
    
    // 2. Agendar verificações futuras se necessário
    await schedulePaymentVerification(payment);
    
    // 3. Atualizar cache se aplicável
    await updatePaymentCache(payment);
    
  } catch (error) {
    console.error('Erro em processos pós-criação:', error);
    // Não falhar a operação principal
  }
}

// Função para notificar sistemas externos
async function notifyExternalSystems(payment: IPaymentDocument): Promise<void> {
  try {
    // Exemplo: Notificar sistema de gestão de pacientes
    if (payment.patientId) {
      const notificationData = {
        event: 'payment_created',
        patientId: payment.patientId,
        paymentId: payment.id,
        amount: payment.mercadoPagoData.transactionAmount,
        status: payment.mercadoPagoData.status,
        paymentMethod: payment.mercadoPagoData.paymentMethodId,
        timestamp: new Date()
      };

      // Implementar chamada para sistema externo
      console.log('EXTERNAL_NOTIFICATION:', JSON.stringify(notificationData, null, 2));
      
      // Exemplo de webhook para outro sistema
      // await fetch('http://patient-management-system/webhook/payment-created', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(notificationData)
      // });
    }
    
  } catch (error) {
    console.error('Erro ao notificar sistemas externos:', error);
  }
}

// Função para agendar verificações futuras
async function schedulePaymentVerification(payment: IPaymentDocument): Promise<void> {
  try {
    // Agendar verificação para pagamentos pendentes
    if (payment.mercadoPagoData.status === 'pending') {
      const verificationData = {
        paymentId: payment.id,
        mercadoPagoId: payment.mercadoPagoData.id,
        scheduleFor: new Date(Date.now() + 5 * 60 * 1000), // 5 minutos
        type: 'status_verification'
      };

      console.log('VERIFICATION_SCHEDULED:', JSON.stringify(verificationData, null, 2));
      
      // Implementar agendamento (ex: Redis, Bull Queue, etc.)
      // await scheduleService.schedule('payment_verification', verificationData);
    }
    
  } catch (error) {
    console.error('Erro ao agendar verificação:', error);
  }
}

// Função para atualizar cache
async function updatePaymentCache(payment: IPaymentDocument): Promise<void> {
  try {
    // Atualizar cache de estatísticas do paciente
    const cacheKey = `patient_payments:${payment.patientId}`;
    
    console.log('CACHE_UPDATE:', { key: cacheKey, paymentId: payment.id });
    
    // Implementar atualização de cache
    // await cacheService.invalidate(cacheKey);
    // await cacheService.set(`payment:${payment.id}`, payment, 3600); // 1 hora
    
  } catch (error) {
    console.error('Erro ao atualizar cache:', error);
  }
}

// Função helper para criação rápida via webhook
export async function createPaymentFromWebhook(
  patientId: string,
  mercadoPagoData: any,
  webhookData: any
): Promise<OperationResult<IPaymentDocument>> {
  const paymentData: Partial<IPaymentDocument> = {
    patientId,
    mercadoPagoData,
    serviceType: 'webhook_created',
    serviceDescription: mercadoPagoData.description || 'Pagamento criado via webhook',
    notes: `Webhook ID: ${webhookData.id} | Action: ${webhookData.action}`,
    tags: ['webhook', 'auto_created'],
    customFields: {
      webhookId: webhookData.id,
      webhookAction: webhookData.action,
      webhookType: webhookData.type,
      webhookLiveMode: webhookData.live_mode,
      webhookDateCreated: webhookData.date_created
    },
    syncStatus: 'synced',
    createdBy: 'webhook_system'
  };

  return createPaymentService(paymentData, { autoProcess: true });
}

export { };
