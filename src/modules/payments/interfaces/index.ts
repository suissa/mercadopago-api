import { Document, Model } from 'mongoose';
import { 
  PaymentStatus, 
  PaymentStatusDetail, 
  MercadoPagoData, 
  PaymentFilters, 
  PaginatedResult, 
  OperationResult, 
  CreateOptions, 
  UpdateOptions,
  SyncStatus
} from '../types';

// Interface principal do documento Payment
export interface IPayment {
  // ID do paciente no PostgreSQL
  patientId: string;
  status: PaymentStatus;
  // Dados do Mercado Pago
  mercadoPagoData: MercadoPagoData;
  
  // Campos de controle
  createdAt: Date;
  updatedAt: Date;
  syncStatus: SyncStatus;
  syncLastAttempt?: Date;
  syncError?: string;
  
  // Campos adicionais de negócio
  serviceType?: string;
  serviceDescription?: string;
  internalReference?: string;
  notes?: string;
  
  // Campos de auditoria
  createdBy?: string;
  updatedBy?: string;
  
  // Metadata adicional
  tags?: string[];
  customFields?: Record<string, any>;
}

// Documento do Mongoose com métodos de instância
export interface IPaymentDocument extends IPayment, Document {
  // Métodos de instância
  toJSON(): IPayment;
  updateSync(status: SyncStatus, error?: string): Promise<IPaymentDocument>;
  isExpired(): boolean;
  canBeRefunded(): boolean;
  calculateRefundableAmount(): number;
}

// Métodos estáticos do modelo
export interface IPaymentModel extends Model<IPaymentDocument> {
  // Métodos de busca
  findByPatientId(patientId: string, filters?: PaymentFilters): Promise<IPaymentDocument[]>;
  findByMercadoPagoId(mercadoPagoId: number): Promise<IPaymentDocument | null>;
  findByExternalReference(externalReference: string): Promise<IPaymentDocument | null>;
  findByStatus(status: PaymentStatus): Promise<IPaymentDocument[]>;
  
  // Métodos de listagem paginada
  listPaginated(filters?: PaymentFilters): Promise<PaginatedResult<IPaymentDocument>>;
  
  // Métodos de criação e atualização
  createPayment(data: Partial<IPayment>, options?: CreateOptions): Promise<IPaymentDocument>;
  updatePayment(id: string, data: Partial<IPayment>, options?: UpdateOptions): Promise<IPaymentDocument>;
  
  // Métodos de sincronização
  syncWithMercadoPago(paymentId: string): Promise<OperationResult<IPaymentDocument>>;
  markAsSynced(paymentId: string): Promise<IPaymentDocument>;
  markSyncFailed(paymentId: string, error: string): Promise<IPaymentDocument>;
  
  // Métodos de estatísticas
  getPaymentStats(patientId?: string): Promise<{
    total: number;
    totalAmount: number;
    byStatus: Record<PaymentStatus, number>;
    byMethod: Record<string, number>;
  }>;
  
  // Métodos de validação
  validatePaymentData(data: Partial<IPayment>): Promise<OperationResult<boolean>>;
}

// Interface para o repositório
export interface IPaymentRepository {
  // Operações CRUD básicas
  create(data: Partial<IPayment>, options?: CreateOptions): Promise<OperationResult<IPaymentDocument>>;
  get(id: string): Promise<OperationResult<IPaymentDocument>>;
  list(filters?: PaymentFilters): Promise<OperationResult<PaginatedResult<IPaymentDocument>>>;
  update(id: string, data: Partial<IPayment>, options?: UpdateOptions): Promise<OperationResult<IPaymentDocument>>;
  delete(id: string): Promise<OperationResult<boolean>>;
  
  // Operações específicas de negócio
  findByPatient(patientId: string, filters?: PaymentFilters): Promise<OperationResult<IPaymentDocument[]>>;
  findByMercadoPagoId(mercadoPagoId: number): Promise<OperationResult<IPaymentDocument>>;
  findByReference(reference: string): Promise<OperationResult<IPaymentDocument>>;
  
  // Operações de sincronização
  updateSync(id: string, status: SyncStatus, error?: string): Promise<OperationResult<IPaymentDocument>>;
  
  // Operações de estatísticas
  getStats(patientId?: string): Promise<OperationResult<any>>;
}

// Interface para o serviço
export interface IPaymentService {
  // Operações CRUD
  createPayment(data: Partial<IPayment>, options?: CreateOptions): Promise<OperationResult<IPaymentDocument>>;
  getPayment(id: string): Promise<OperationResult<IPaymentDocument>>;
  listPayments(filters?: PaymentFilters): Promise<OperationResult<PaginatedResult<IPaymentDocument>>>;
  updatePayment(id: string, data: Partial<IPayment>, options?: UpdateOptions): Promise<OperationResult<IPaymentDocument>>;
  
  // Operações de negócio
  processWebhookNotification(mercadoPagoId: number, webhookData: any): Promise<OperationResult<IPaymentDocument>>;
  syncPaymentWithMercadoPago(paymentId: string): Promise<OperationResult<IPaymentDocument>>;
  refundPayment(paymentId: string, amount?: number): Promise<OperationResult<any>>;
  
  // Operações de consulta
  getPaymentsByPatient(patientId: string, filters?: PaymentFilters): Promise<OperationResult<IPaymentDocument[]>>;
  getPaymentByMercadoPagoId(mercadoPagoId: number): Promise<OperationResult<IPaymentDocument>>;
  getPaymentByReference(reference: string): Promise<OperationResult<IPaymentDocument>>;
  
  // Operações de relatório
  getPaymentStatistics(patientId?: string): Promise<OperationResult<any>>;
  getPaymentHistory(patientId: string): Promise<OperationResult<any>>;
  
  // Operações de validação
  validatePaymentData(data: Partial<IPayment>): Promise<OperationResult<boolean>>;
}

// Interface para dados de entrada da API
export interface CreatePaymentRequest {
  patientId: string;
  serviceType?: string;
  serviceDescription?: string;
  internalReference?: string;
  notes?: string;
  tags?: string[];
  customFields?: Record<string, any>;
  mercadoPagoData: Partial<MercadoPagoData>;
}

export interface UpdatePaymentRequest {
  patientId?: string;
  serviceType?: string;
  serviceDescription?: string;
  internalReference?: string;
  notes?: string;
  tags?: string[];
  customFields?: Record<string, any>;
  mercadoPagoData?: Partial<MercadoPagoData>;
}

// Interface para resposta da API
export interface PaymentResponse {
  id: string;
  patientId: string;
  mercadoPagoId: number;
  status: PaymentStatus;
  statusDetail: PaymentStatusDetail;
  amount: number;
  currency: string;
  paymentMethod: string;
  externalReference?: string;
  serviceType?: string;
  serviceDescription?: string;
  internalReference?: string;
  notes?: string;
  tags?: string[];
  customFields?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  syncStatus: SyncStatus;
  syncLastAttempt?: Date;
  syncError?: string;
}

// Interface para configuração do banco
export interface DatabaseConfig {
  uri: string;
  options?: {
    maxPoolSize?: number;
    serverSelectionTimeoutMS?: number;
    socketTimeoutMS?: number;
    heartbeatFrequencyMS?: number;
    maxIdleTimeMS?: number;
    retryWrites?: boolean;
    w?: string | number;
    readPreference?: string;
  };
}

// Interface para middleware de validação
export interface ValidationMiddleware {
  validateCreatePayment(data: CreatePaymentRequest): Promise<OperationResult<boolean>>;
  validateUpdatePayment(data: UpdatePaymentRequest): Promise<OperationResult<boolean>>;
  validatePaymentId(id: string): Promise<OperationResult<boolean>>;
  validatePatientId(patientId: string): Promise<OperationResult<boolean>>;
}

// Interface para logs e auditoria
export interface PaymentAuditLog {
  paymentId: string;
  action: string;
  userId?: string;
  changes?: Record<string, any>;
  timestamp: Date;
  ipAddress?: string;
  userAgent?: string;
}

export { };
