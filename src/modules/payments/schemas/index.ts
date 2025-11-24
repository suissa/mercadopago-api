import { Schema, Types } from 'mongoose';
import { 
  PaymentStatus, 
  PaymentStatusDetail, 
  PaymentMethodType,
  SyncStatus
} from '../types';

// Schema para dados do pagador
const payerDataSchema = new Schema({
  id: { type: String },
  email: { type: String, required: true },
  firstName: { type: String },
  lastName: { type: String },
  phone: {
    areaCode: { type: String },
    number: { type: String }
  },
  identification: {
    type: { type: String },
    number: { type: String }
  },
  address: {
    streetName: { type: String },
    streetNumber: { type: String },
    zipCode: { type: String },
    city: { type: String },
    state: { type: String },
    country: { type: String }
  }
}, { _id: false });

// Schema para dados da transação
const transactionDataSchema = new Schema({
  netReceivedAmount: { type: Number },
  totalPaidAmount: { type: Number },
  overpaidAmount: { type: Number },
  externalResourceUrl: { type: String },
  installmentAmount: { type: Number },
  financialInstitution: { type: String },
  paymentMethodReferenceId: { type: String },
  payableDeduction: { type: Number },
  payableGross: { type: Number },
  payableNet: { type: Number },
  verificationType: { type: String },
  verificationCodeUrl: { type: String },
  bankTransferId: { type: String },
  bankInfo: {
    payer: {
      accountId: { type: String },
      id: { type: String },
      longName: { type: String }
    },
    collector: {
      accountId: { type: String },
      longName: { type: String }
    }
  }
}, { _id: false });

// Schema para dados do PIX
const pixDataSchema = new Schema({
  qrCode: { type: String },
  qrCodeBase64: { type: String },
  ticketUrl: { type: String }
}, { _id: false });

// Schema para dados do cartão
const cardDataSchema = new Schema({
  id: { type: String },
  firstSixDigits: { type: String },
  lastFourDigits: { type: String },
  expirationMonth: { type: Number },
  expirationYear: { type: Number },
  dateCreated: { type: Date },
  dateLastUpdated: { type: Date },
  cardholder: {
    name: { type: String },
    identification: {
      type: { type: String },
      number: { type: String }
    }
  }
}, { _id: false });

// Schema para detalhes de reembolso
const refundDataSchema = new Schema({
  id: { type: Number },
  paymentId: { type: Number },
  amount: { type: Number },
  metadata: { type: Schema.Types.Mixed },
  source: {
    id: { type: String },
    name: { type: String },
    type: { type: String }
  },
  dateCreated: { type: Date },
  uniqueSequenceNumber: { type: String }
}, { _id: false });

// Schema para detalhes de taxa
const feeDetailSchema = new Schema({
  type: { type: String },
  amount: { type: Number },
  feePayer: { type: String }
}, { _id: false });

// Schema para dados do Mercado Pago
const mercadoPagoDataSchema = new Schema({
  id: { 
    type: Number, 
    required: true,
    unique: true,
    index: true
  },
  dateCreated: { 
    type: Date, 
    required: true,
    index: true
  },
  dateApproved: { type: Date },
  dateLastUpdated: { 
    type: Date, 
    required: true 
  },
  moneyReleaseDate: { type: Date },
  operationType: { type: String },
  issuerId: { type: String },
  paymentMethodId: { 
    type: String,
    index: true
  },
  paymentTypeId: { type: String },
  status: { 
    type: String, 
    enum: Object.values(['pending', 'approved', 'authorized', 'in_process', 'rejected', 'cancelled', 'refunded', 'charged_back'] as PaymentStatus[]),
    required: true,
    index: true
  },
  statusDetail: { 
    type: String,
    required: true
  },
  currencyId: { 
    type: String, 
    required: true,
    default: 'BRL'
  },
  description: { type: String },
  liveMode: { 
    type: Boolean, 
    required: true,
    default: false,
    index: true
  },
  sponsorId: { type: String },
  authorizationCode: { type: String },
  collectorId: { type: Number },
  payer: { 
    type: payerDataSchema, 
    required: true 
  },
  metadata: { type: Schema.Types.Mixed },
  order: { type: Schema.Types.Mixed },
  externalReference: { 
    type: String,
    index: true
  },
  transactionAmount: { 
    type: Number, 
    required: true,
    min: 0
  },
  transactionAmountRefunded: { 
    type: Number,
    default: 0,
    min: 0
  },
  couponAmount: { 
    type: Number,
    default: 0
  },
  differentialPricingId: { type: String },
  deductionSchema: { type: String },
  transactionDetails: { type: transactionDataSchema },
  feeDetails: [feeDetailSchema],
  captured: { 
    type: Boolean,
    default: true
  },
  binaryMode: { 
    type: Boolean,
    default: false
  },
  callForAuthorizeId: { type: String },
  statementDescriptor: { type: String },
  installments: { 
    type: Number,
    default: 1,
    min: 1
  },
  card: { type: cardDataSchema },
  notificationUrl: { type: String },
  refunds: [refundDataSchema],
  processingMode: { type: String },
  merchantAccountId: { type: String },
  acquirer: { type: String },
  merchantNumber: { type: String },
  pointOfInteraction: {
    type: { type: String },
    subType: { type: String },
    linkedTo: { type: String },
    transactionData: { type: pixDataSchema }
  }
}, { _id: false });

// Schema principal do Payment
export const paymentSchema = new Schema({
  // ID do paciente no PostgreSQL
  patientId: {
    type: String,
    required: [true, 'ID do paciente é obrigatório'],
    index: true,
    trim: true
  },

  // Dados do Mercado Pago
  mercadoPagoData: {
    type: mercadoPagoDataSchema,
    required: [true, 'Dados do Mercado Pago são obrigatórios']
  },

  // Campos de controle
  syncStatus: {
    type: String,
    enum: Object.values(['pending', 'synced', 'failed', 'conflict'] as SyncStatus[]),
    default: 'pending',
    index: true
  },
  syncLastAttempt: { type: Date },
  syncError: { type: String },

  // Campos adicionais de negócio
  serviceType: {
    type: String,
    trim: true,
    index: true
  },
  serviceDescription: {
    type: String,
    trim: true
  },
  internalReference: {
    type: String,
    trim: true,
    index: true
  },
  notes: {
    type: String,
    trim: true
  },

  // Campos de auditoria
  createdBy: {
    type: String,
    trim: true
  },
  updatedBy: {
    type: String,
    trim: true
  },

  // Metadata adicional
  tags: [{
    type: String,
    trim: true
  }],
  customFields: {
    type: Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true, // Adiciona createdAt e updatedAt automaticamente
  collection: 'payments',
  versionKey: false,
  toJSON: {
    transform: function(doc: any, ret: any) {
      delete ret.__v;
      return ret;
    }
  },
  toObject: {
    transform: function(doc: any, ret: any) {
      delete ret.__v;
      return ret;
    }
  }
});

// Índices compostos para otimização de consultas
paymentSchema.index({ patientId: 1, createdAt: -1 });
paymentSchema.index({ 'mercadoPagoData.id': 1 }, { unique: true });
paymentSchema.index({ 'mercadoPagoData.externalReference': 1 });
paymentSchema.index({ 'mercadoPagoData.status': 1, createdAt: -1 });
paymentSchema.index({ syncStatus: 1, syncLastAttempt: 1 });
paymentSchema.index({ serviceType: 1, createdAt: -1 });
paymentSchema.index({ tags: 1 });

// Índices de texto para busca
paymentSchema.index({
  'mercadoPagoData.description': 'text',
  'serviceDescription': 'text',
  'notes': 'text',
  'internalReference': 'text'
});

// Middleware pre-save
paymentSchema.pre('save', function(next) {
  // Validações adicionais antes de salvar
  if (this.isNew) {
    // Verificar se o ID do Mercado Pago não é duplicado
    if (!this.mercadoPagoData?.id) {
      return next(new Error('ID do Mercado Pago é obrigatório'));
    }
  }

  // Atualizar updatedBy se disponível no contexto
  if (this.isModified() && !this.isNew) {
    this.syncStatus = 'pending';
  }

  next();
});

// Middleware pre-validate
paymentSchema.pre('validate', function(next) {
  // Validar formato do patientId
  if (this.patientId && !/^[a-zA-Z0-9-_]+$/.test(this.patientId)) {
    return next(new Error('Formato inválido para ID do paciente'));
  }

  // Validar valor mínimo da transação
  if (this.mercadoPagoData?.transactionAmount && this.mercadoPagoData.transactionAmount < 0.01) {
    return next(new Error('Valor da transação deve ser maior que R$ 0,01'));
  }

  next();
});

// Middleware post-save
paymentSchema.post('save', function(doc) {
  // Log da operação (pode ser integrado com sistema de auditoria)
  console.log(`Payment saved: ${doc._id} for patient: ${doc.patientId}`);
});

// Middleware para tratamento de erros
paymentSchema.post('save', function(error: any, doc: any, next: any) {
  if (error.name === 'MongoServerError' && error.code === 11000) {
    // Erro de duplicação
    if (error.message.includes('mercadoPagoData.id')) {
      next(new Error('Pagamento com este ID do Mercado Pago já existe'));
    } else {
      next(new Error('Dados duplicados encontrados'));
    }
  } else {
    next(error);
  }
});

export { };
