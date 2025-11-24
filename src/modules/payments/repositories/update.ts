import { 
  IPaymentDocument 
} from '../interfaces';
import { 
  OperationResult, 
  UpdateOptions,
  SyncStatus 
} from '../types';
import { PaymentModel } from '../models';
import mongoose from 'mongoose';

export async function updatePayment(
  id: string, 
  data: Partial<IPaymentDocument>, 
  options?: UpdateOptions
): Promise<OperationResult<IPaymentDocument>> {
  const startTime = Date.now();
  
  try {
    // Validar ID
    if (!id || typeof id !== 'string') {
      return {
        success: false,
        error: {
          code: 'INVALID_ID',
          message: 'ID deve ser uma string válida'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'update_payment',
          executionTime: Date.now() - startTime
        }
      };
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return {
        success: false,
        error: {
          code: 'INVALID_OBJECT_ID',
          message: 'ID não é um ObjectId válido do MongoDB'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'update_payment',
          executionTime: Date.now() - startTime
        }
      };
    }

    // Validar dados de entrada
    if (!data || Object.keys(data).length === 0) {
      return {
        success: false,
        error: {
          code: 'NO_UPDATE_DATA',
          message: 'Nenhum dado fornecido para atualização'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'update_payment',
          executionTime: Date.now() - startTime
        }
      };
    }

    // Preparar dados de atualização
    const updateData: any = { ...data };
    
    // Atualizar timestamp
    updateData.updatedAt = new Date();
    
    // Se dados do Mercado Pago foram atualizados, marcar para sincronização
    if (updateData.mercadoPagoData) {
      updateData.syncStatus = 'pending';
      updateData.syncLastAttempt = new Date();
    }

    // Remover campos que não devem ser atualizados diretamente
    delete updateData._id;
    delete updateData.id;
    delete updateData.createdAt;

    // Validação apenas (sem salvar)
    if (options?.validateOnly) {
      const existingPayment = await PaymentModel.findById(id).exec();
      
      if (!existingPayment) {
        return {
          success: false,
          error: {
            code: 'PAYMENT_NOT_FOUND',
            message: 'Pagamento não encontrado'
          },
          metadata: {
            timestamp: new Date(),
            operation: 'update_payment_validate_only',
            executionTime: Date.now() - startTime
          }
        };
      }

      // Criar objeto temporário para validação
      const tempPayment = { ...existingPayment.toObject(), ...updateData };
      const validationPayment = new PaymentModel(tempPayment);
      
      if (!options.skipValidation) {
        await validationPayment.validate();
      }

      return {
        success: true,
        data: validationPayment,
        metadata: {
          timestamp: new Date(),
          operation: 'update_payment_validate_only',
          executionTime: Date.now() - startTime
        }
      };
    }

    // Opções de atualização
    const mongoOptions: any = {
      new: true, // Retornar documento atualizado
      runValidators: !options?.skipValidation
    };

    if (options?.upsert) {
      mongoOptions.upsert = true;
      mongoOptions.setDefaultsOnInsert = true;
    }

    // Executar atualização
    const updatedPayment = await PaymentModel.findByIdAndUpdate(
      id,
      updateData,
      mongoOptions
    ).exec();

    if (!updatedPayment) {
      return {
        success: false,
        error: {
          code: 'PAYMENT_NOT_FOUND',
          message: 'Pagamento não encontrado'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'update_payment',
          executionTime: Date.now() - startTime
        }
      };
    }

    return {
      success: true,
      data: updatedPayment,
      metadata: {
        timestamp: new Date(),
        operation: 'update_payment',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    // Tratar diferentes tipos de erro
    let errorCode = 'UPDATE_ERROR';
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
          value: error.value,
          id: id
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'update_payment',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para atualizar status de sincronização
export async function updateSyncStatus(
  id: string,
  status: SyncStatus,
  error?: string
): Promise<OperationResult<IPaymentDocument>> {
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
          operation: 'update_sync_status',
          executionTime: Date.now() - startTime
        }
      };
    }

    const validStatuses: SyncStatus[] = ['pending', 'synced', 'failed', 'conflict'];
    
    if (!validStatuses.includes(status)) {
      return {
        success: false,
        error: {
          code: 'INVALID_SYNC_STATUS',
          message: `Status de sincronização deve ser um dos seguintes: ${validStatuses.join(', ')}`
        },
        metadata: {
          timestamp: new Date(),
          operation: 'update_sync_status',
          executionTime: Date.now() - startTime
        }
      };
    }

    const updateData: any = {
      syncStatus: status,
      syncLastAttempt: new Date(),
      updatedAt: new Date()
    };

    if (error) {
      updateData.syncError = error;
    } else {
      updateData.$unset = { syncError: 1 };
    }

    const updatedPayment = await PaymentModel.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    ).exec();

    if (!updatedPayment) {
      return {
        success: false,
        error: {
          code: 'PAYMENT_NOT_FOUND',
          message: 'Pagamento não encontrado'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'update_sync_status',
          executionTime: Date.now() - startTime
        }
      };
    }

    return {
      success: true,
      data: updatedPayment,
      metadata: {
        timestamp: new Date(),
        operation: 'update_sync_status',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'UPDATE_SYNC_STATUS_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          id: id,
          status: status,
          error: error
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'update_sync_status',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para atualizar dados do Mercado Pago
export async function updateMercadoPagoData(
  id: string,
  mercadoPagoData: any
): Promise<OperationResult<IPaymentDocument>> {
  const updateData = {
    mercadoPagoData,
    syncStatus: 'synced' as SyncStatus,
    syncLastAttempt: new Date()
  };

  return updatePayment(id, updateData);
}

// Função para atualizar múltiplos pagamentos
export async function updateMultiplePayments(
  updates: Array<{
    id: string;
    data: Partial<IPaymentDocument>;
  }>,
  options?: UpdateOptions
): Promise<OperationResult<{
  successful: IPaymentDocument[];
  failed: Array<{
    id: string;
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
  const failed: Array<{ id: string; data: Partial<IPaymentDocument>; error: string }> = [];

  try {
    for (const update of updates) {
      const result = await updatePayment(update.id, update.data, options);
      
      if (result.success && result.data) {
        successful.push(result.data);
      } else {
        failed.push({
          id: update.id,
          data: update.data,
          error: result.error?.message || 'Erro desconhecido'
        });
      }
    }

    const summary = {
      total: updates.length,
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
        operation: 'update_multiple_payments',
        executionTime: Date.now() - startTime
      }
    };

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'BATCH_UPDATE_ERROR',
        message: error.message,
        details: {
          successfulCount: successful.length,
          failedCount: failed.length,
          totalCount: updates.length
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'update_multiple_payments',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para atualizar com base no ID do Mercado Pago
export async function updateByMercadoPagoId(
  mercadoPagoId: number,
  data: Partial<IPaymentDocument>,
  options?: UpdateOptions
): Promise<OperationResult<IPaymentDocument>> {
  const startTime = Date.now();
  
  try {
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
          operation: 'update_by_mercadopago_id',
          executionTime: Date.now() - startTime
        }
      };
    }

    return updatePayment(payment.id, data, options);

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'UPDATE_BY_MERCADOPAGO_ID_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          mercadoPagoId: mercadoPagoId
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'update_by_mercadopago_id',
        executionTime: Date.now() - startTime
      }
    };
  }
}

// Função para patch (atualização parcial) com merge inteligente
export async function patchPayment(
  id: string,
  patchData: Record<string, any>,
  options?: UpdateOptions
): Promise<OperationResult<IPaymentDocument>> {
  const startTime = Date.now();
  
  try {
    // Buscar pagamento existente
    const existingPayment = await PaymentModel.findById(id).exec();
    
    if (!existingPayment) {
      return {
        success: false,
        error: {
          code: 'PAYMENT_NOT_FOUND',
          message: 'Pagamento não encontrado'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'patch_payment',
          executionTime: Date.now() - startTime
        }
      };
    }

         // Fazer merge inteligente dos dados - usar tipo any para flexibilidade no patch
     const mergedData: any = { ...existingPayment.toObject() };
     
     for (const [key, value] of Object.entries(patchData)) {
       if (key === 'mercadoPagoData' && typeof value === 'object' && value !== null) {
         // Merge profundo para mercadoPagoData
         mergedData.mercadoPagoData = {
           ...mergedData.mercadoPagoData,
           ...value
         };
       } else if (key === 'customFields' && typeof value === 'object' && value !== null) {
         // Merge profundo para customFields
         mergedData.customFields = {
           ...mergedData.customFields,
           ...value
         };
       } else if (key === 'tags' && Array.isArray(value)) {
         // Merge de arrays (união sem duplicatas)
         const existingTags = mergedData.tags || [];
         mergedData.tags = [...new Set([...existingTags, ...value])];
       } else {
         // Substituição direta para outros campos válidos
         mergedData[key] = value;
       }
     }

     // Remover dados que não devem ser passados para o update
     delete mergedData._id;
     delete mergedData.__v;

         return updatePayment(id, mergedData, options);

  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'PATCH_ERROR',
        message: error.message,
        details: {
          originalError: error.message,
          errorName: error.name,
          id: id,
          patchData: patchData
        }
      },
      metadata: {
        timestamp: new Date(),
        operation: 'patch_payment',
        executionTime: Date.now() - startTime
      }
    };
  }
}

export { };
