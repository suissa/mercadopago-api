import { model } from 'mongoose';
import { 
  IPaymentDocument, 
  IPaymentModel 
} from '../interfaces';
import { paymentSchema } from '../schemas';
import { 
  PaymentStatus, 
  PaymentFilters, 
  PaginatedResult, 
  OperationResult, 
  CreateOptions, 
  UpdateOptions,
  SyncStatus
} from '../types';

// Métodos de instância
paymentSchema.methods.toJSON = function(): any {
  const obj = this.toObject();
  obj.id = obj._id;
  delete obj._id;
  delete obj.__v;
  return obj;
};

paymentSchema.methods.updateSync = async function(status: SyncStatus, error?: string): Promise<IPaymentDocument> {
  this.syncStatus = status;
  this.syncLastAttempt = new Date();
  if (error) {
    this.syncError = error;
  } else {
    this.syncError = undefined;
  }
  return await this.save();
};

paymentSchema.methods.isExpired = function(): boolean {
  if (!this.mercadoPagoData?.dateCreated) return false;
  
  const createdDate = new Date(this.mercadoPagoData.dateCreated);
  const now = new Date();
  const diffInHours = (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60);
  
  // Considerar expirado após 24 horas para PIX, 7 dias para boleto
  const expirationHours = this.mercadoPagoData.paymentMethodId === 'pix' ? 24 : 168;
  
  return diffInHours > expirationHours && this.mercadoPagoData.status === 'pending';
};

paymentSchema.methods.canBeRefunded = function(): boolean {
  const allowedStatuses: PaymentStatus[] = ['approved', 'authorized'];
  return allowedStatuses.includes(this.mercadoPagoData.status) && 
         (this.mercadoPagoData.transactionAmountRefunded || 0) < this.mercadoPagoData.transactionAmount;
};

paymentSchema.methods.calculateRefundableAmount = function(): number {
  if (!this.canBeRefunded()) return 0;
  
  const totalAmount = this.mercadoPagoData.transactionAmount;
  const refundedAmount = this.mercadoPagoData.transactionAmountRefunded || 0;
  
  return totalAmount - refundedAmount;
};

// Métodos estáticos
paymentSchema.statics.findByPatientId = async function(
  patientId: string, 
  filters?: PaymentFilters
): Promise<IPaymentDocument[]> {
  const query: any = { patientId };
  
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
  
  if (filters?.amountFrom || filters?.amountTo) {
    query['mercadoPagoData.transactionAmount'] = {};
    if (filters.amountFrom) {
      query['mercadoPagoData.transactionAmount'].$gte = filters.amountFrom;
    }
    if (filters.amountTo) {
      query['mercadoPagoData.transactionAmount'].$lte = filters.amountTo;
    }
  }
  
  let queryBuilder = this.find(query);
  
  // Ordenação
  const sortField = filters?.sortBy || 'createdAt';
  const sortOrder = filters?.sortOrder === 'asc' ? 1 : -1;
  queryBuilder = queryBuilder.sort({ [sortField]: sortOrder });
  
  // Paginação
  if (filters?.offset) {
    queryBuilder = queryBuilder.skip(filters.offset);
  }
  
  if (filters?.limit) {
    queryBuilder = queryBuilder.limit(filters.limit);
  }
  
  return await queryBuilder.exec();
};

paymentSchema.statics.findByMercadoPagoId = async function(
  mercadoPagoId: number
): Promise<IPaymentDocument | null> {
  return await this.findOne({ 'mercadoPagoData.id': mercadoPagoId }).exec();
};

paymentSchema.statics.findByExternalReference = async function(
  externalReference: string
): Promise<IPaymentDocument | null> {
  return await this.findOne({ 'mercadoPagoData.externalReference': externalReference }).exec();
};

paymentSchema.statics.findByStatus = async function(
  status: PaymentStatus
): Promise<IPaymentDocument[]> {
  return await this.find({ 'mercadoPagoData.status': status }).exec();
};

paymentSchema.statics.listPaginated = async function(
  filters?: PaymentFilters
): Promise<PaginatedResult<IPaymentDocument>> {
  const query: any = {};
  
  // Aplicar filtros
  if (filters?.patientId) {
    query.patientId = filters.patientId;
  }
  
  if (filters?.status) {
    query['mercadoPagoData.status'] = filters.status;
  }
  
  if (filters?.paymentMethodId) {
    query['mercadoPagoData.paymentMethodId'] = filters.paymentMethodId;
  }
  
  if (filters?.externalReference) {
    query['mercadoPagoData.externalReference'] = filters.externalReference;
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
  
  if (filters?.amountFrom || filters?.amountTo) {
    query['mercadoPagoData.transactionAmount'] = {};
    if (filters.amountFrom) {
      query['mercadoPagoData.transactionAmount'].$gte = filters.amountFrom;
    }
    if (filters.amountTo) {
      query['mercadoPagoData.transactionAmount'].$lte = filters.amountTo;
    }
  }
  
  if (filters?.mercadoPagoPaymentId) {
    query['mercadoPagoData.id'] = filters.mercadoPagoPaymentId;
  }
  
  // Configuração de paginação
  const page = Math.max(1, Math.floor((filters?.offset || 0) / (filters?.limit || 10)) + 1);
  const limit = Math.min(100, Math.max(1, filters?.limit || 10));
  const skip = (page - 1) * limit;
  
  // Ordenação
  const sortField = filters?.sortBy || 'createdAt';
  const sortOrder = filters?.sortOrder === 'asc' ? 1 : -1;
  const sort = { [sortField]: sortOrder };
  
  // Executar consultas
  const [data, total] = await Promise.all([
    this.find(query).sort(sort).skip(skip).limit(limit).exec(),
    this.countDocuments(query).exec()
  ]);
  
  const totalPages = Math.ceil(total / limit);
  
  return {
    data,
    total,
    page,
    limit,
    hasNext: page < totalPages,
    hasPrev: page > 1
  };
};

paymentSchema.statics.createPayment = async function(
  data: Partial<IPaymentDocument>, 
  options?: CreateOptions
): Promise<IPaymentDocument> {
  if (options?.validateOnly) {
    // Apenas validar sem salvar
    const payment = new this(data);
    await payment.validate();
    return payment;
  }
  
  const payment = new this(data);
  
  if (options?.autoProcess) {
    // Lógica adicional de processamento automático
    payment.syncStatus = 'pending';
  }
  
  return await payment.save();
};

paymentSchema.statics.updatePayment = async function(
  id: string, 
  data: Partial<IPaymentDocument>, 
  options?: UpdateOptions
): Promise<IPaymentDocument> {
  const updateOptions: any = { 
    new: true, 
    runValidators: !options?.skipValidation 
  };
  
  if (options?.upsert) {
    updateOptions.upsert = true;
    updateOptions.setDefaultsOnInsert = true;
  }
  
  // Atualizar syncStatus se dados do Mercado Pago foram modificados
  if (data.mercadoPagoData) {
    data.syncStatus = 'pending';
    data.syncLastAttempt = new Date();
  }
  
  const payment = await this.findByIdAndUpdate(id, data, updateOptions).exec();
  
  if (!payment) {
    throw new Error('Pagamento não encontrado');
  }
  
  return payment;
};

paymentSchema.statics.syncWithMercadoPago = async function(
  paymentId: string
): Promise<OperationResult<IPaymentDocument>> {
  try {
    const payment = await this.findById(paymentId).exec();
    
    if (!payment) {
      return {
        success: false,
        error: {
          code: 'PAYMENT_NOT_FOUND',
          message: 'Pagamento não encontrado'
        },
        metadata: {
          timestamp: new Date(),
          operation: 'sync_with_mercadopago'
        }
      };
    }
    
    // Aqui seria implementada a lógica de sincronização com o Mercado Pago
    // Por enquanto, apenas marcar como tentativa de sincronização
    await payment.updateSync('pending');
    
    return {
      success: true,
      data: payment,
      metadata: {
        timestamp: new Date(),
        operation: 'sync_with_mercadopago'
      }
    };
  } catch (error: any) {
    return {
      success: false,
      error: {
        code: 'SYNC_ERROR',
        message: error.message,
        details: error
      },
      metadata: {
        timestamp: new Date(),
        operation: 'sync_with_mercadopago'
      }
    };
  }
};

paymentSchema.statics.markAsSynced = async function(
  paymentId: string
): Promise<IPaymentDocument> {
  const payment = await this.findById(paymentId).exec();
  
  if (!payment) {
    throw new Error('Pagamento não encontrado');
  }
  
  return await payment.updateSync('synced');
};

paymentSchema.statics.markSyncFailed = async function(
  paymentId: string, 
  error: string
): Promise<IPaymentDocument> {
  const payment = await this.findById(paymentId).exec();
  
  if (!payment) {
    throw new Error('Pagamento não encontrado');
  }
  
  return await payment.updateSync('failed', error);
};

paymentSchema.statics.getPaymentStats = async function(
  patientId?: string
): Promise<{
  total: number;
  totalAmount: number;
  byStatus: Record<PaymentStatus, number>;
  byMethod: Record<string, number>;
}> {
  const matchStage: any = {};
  
  if (patientId) {
    matchStage.patientId = patientId;
  }
  
  const pipeline = [
    { $match: matchStage },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        totalAmount: { $sum: '$mercadoPagoData.transactionAmount' },
        statusCounts: {
          $push: '$mercadoPagoData.status'
        },
        methodCounts: {
          $push: '$mercadoPagoData.paymentMethodId'
        }
      }
    }
  ];
  
  const [result] = await this.aggregate(pipeline).exec();
  
  if (!result) {
    return {
      total: 0,
      totalAmount: 0,
      byStatus: {} as Record<PaymentStatus, number>,
      byMethod: {}
    };
  }
  
  // Contar por status
  const byStatus: Record<PaymentStatus, number> = {} as any;
  result.statusCounts.forEach((status: PaymentStatus) => {
    byStatus[status] = (byStatus[status] || 0) + 1;
  });
  
  // Contar por método
  const byMethod: Record<string, number> = {};
  result.methodCounts.forEach((method: string) => {
    byMethod[method] = (byMethod[method] || 0) + 1;
  });
  
  return {
    total: result.total,
    totalAmount: result.totalAmount,
    byStatus,
    byMethod
  };
};

paymentSchema.statics.validatePaymentData = async function(
  data: Partial<IPaymentDocument>
): Promise<OperationResult<boolean>> {
  try {
    const payment = new this(data);
    await payment.validate();
    
    return {
      success: true,
      data: true,
      metadata: {
        timestamp: new Date(),
        operation: 'validate_payment_data'
      }
    };
  } catch (error: any) {
    return {
      success: false,
      data: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: error.message,
        details: error.errors
      },
      metadata: {
        timestamp: new Date(),
        operation: 'validate_payment_data'
      }
    };
  }
};

// Criar e exportar o modelo
export const PaymentModel = model<IPaymentDocument, IPaymentModel>('Payment', paymentSchema);

// Exportar também como Payment para compatibilidade com testes
export const Payment = PaymentModel;

export { };
