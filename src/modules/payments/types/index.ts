// Status possíveis de um pagamento
export type PaymentStatus = 
  | 'pending'
  | 'approved'
  | 'authorized'
  | 'in_process'
  | 'rejected'
  | 'cancelled'
  | 'refunded'
  | 'charged_back';

// Detalhes do status de pagamento
export type PaymentStatusDetail = 
  | 'pending_waiting_payment'
  | 'pending_waiting_transfer'
  | 'pending_review_manual'
  | 'approved'
  | 'rejected_insufficient_amount'
  | 'rejected_other_reason'
  | 'rejected_by_bank'
  | 'rejected_insufficient_data'
  | 'rejected_duplicate_payment'
  | 'rejected_card_disabled'
  | 'rejected_bad_filled_card_number'
  | 'rejected_bad_filled_date'
  | 'rejected_bad_filled_other'
  | 'rejected_bad_filled_security_code'
  | 'rejected_blacklist'
  | 'rejected_high_risk'
  | 'rejected_max_attempts'
  | 'cancelled'
  | 'refunded'
  | 'charged_back';

// Métodos de pagamento suportados
export type PaymentMethodType = 
  | 'credit_card'
  | 'debit_card'
  | 'ticket'
  | 'bank_transfer'
  | 'digital_currency'
  | 'digital_wallet'
  | 'voucher_card'
  | 'crypto_currency'
  | 'account_money';

// Dados do pagador
export interface PayerData {
  id?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: {
    areaCode?: string;
    number?: string;
  };
  identification?: {
    type: string;
    number: string;
  };
  address?: {
    streetName?: string;
    streetNumber?: string;
    zipCode?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

// Dados da transação
export interface TransactionData {
  netReceivedAmount?: number;
  totalPaidAmount?: number;
  overpaidAmount?: number;
  externalResourceUrl?: string;
  installmentAmount?: number;
  financialInstitution?: string;
  paymentMethodReferenceId?: string;
  payableDeduction?: number;
  payableGross?: number;
  payableNet?: number;
  verificationType?: string;
  verificationCodeUrl?: string;
  bankTransferId?: string;
  bankInfo?: {
    payer?: {
      accountId?: string;
      id?: string;
      longName?: string;
    };
    collector?: {
      accountId?: string;
      longName?: string;
    };
  };
}

// Dados específicos do PIX
export interface PixData {
  qrCode?: string;
  qrCodeBase64?: string;
  ticketUrl?: string;
}

// Dados do cartão (apenas informações não sensíveis)
export interface CardData {
  id?: string;
  firstSixDigits?: string;
  lastFourDigits?: string;
  expirationMonth?: number;
  expirationYear?: number;
  dateCreated?: Date;
  dateLastUpdated?: Date;
  cardholder?: {
    name?: string;
    identification?: {
      type?: string;
      number?: string;
    };
  };
}

// Detalhes de reembolso
export interface RefundData {
  id?: number;
  paymentId?: number;
  amount?: number;
  metadata?: Record<string, any>;
  source?: {
    id?: string;
    name?: string;
    type?: string;
  };
  dateCreated?: Date;
  uniqueSequenceNumber?: string;
}

// Dados de taxa
export interface FeeDetail {
  type?: string;
  amount?: number;
  feePayer?: string;
}

// Informações do Mercado Pago
export interface MercadoPagoData {
  id: number;
  dateCreated: Date;
  dateApproved?: Date;
  dateLastUpdated: Date;
  moneyReleaseDate?: Date;
  operationType?: string;
  issuerId?: string;
  paymentMethodId?: string;
  paymentTypeId?: string;
  status: PaymentStatus;
  statusDetail: PaymentStatusDetail;
  currencyId: string;
  description?: string;
  liveMode: boolean;
  sponsorId?: string;
  authorizationCode?: string;
  collectorId?: number;
  payer: PayerData;
  metadata?: Record<string, any>;
  order?: Record<string, any>;
  externalReference?: string;
  transactionAmount: number;
  transactionAmountRefunded?: number;
  couponAmount?: number;
  differentialPricingId?: string;
  deductionSchema?: string;
  transactionDetails?: TransactionData;
  feeDetails?: FeeDetail[];
  captured?: boolean;
  binaryMode?: boolean;
  callForAuthorizeId?: string;
  statementDescriptor?: string;
  installments?: number;
  card?: CardData;
  notificationUrl?: string;
  refunds?: RefundData[];
  processingMode?: string;
  merchantAccountId?: string;
  acquirer?: string;
  merchantNumber?: string;
  pointOfInteraction?: {
    type?: string;
    subType?: string;
    linkedTo?: string;
    transactionData?: PixData;
  };
}

// Interface base para filtros
export interface BaseFilter {
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// Filtros para listagem de pagamentos
export interface PaymentFilters extends BaseFilter {
  patientId?: string;
  status?: PaymentStatus;
  paymentMethodId?: string;
  externalReference?: string;
  dateFrom?: Date;
  dateTo?: Date;
  amountFrom?: number;
  amountTo?: number;
  mercadoPagoPaymentId?: number;
}

// Opções para criação
export interface CreateOptions {
  validateOnly?: boolean;
  autoProcess?: boolean;
}

// Opções para atualização
export interface UpdateOptions {
  validateOnly?: boolean;
  skipValidation?: boolean;
  upsert?: boolean;
  method?: 'replace' | 'patch';
  validate?: boolean;
  addToLog?: boolean;
}

// Opções de paginação
export interface PaginationOptions {
  page: number;
  limit: number;
}

// Opções de ordenação
export interface SortOptions {
  field: string;
  order: 1 | -1; // 1 para ASC, -1 para DESC
}

// Filtros para listagem (versão mais detalhada)
export interface ListFilterOptions {
  patientId?: string;
  status?: PaymentStatus;
  paymentMethod?: string;
  mercadoPagoId?: number;
  externalReference?: string;
  syncStatus?: SyncStatus;
  dateRange?: {
    start?: Date;
    end?: Date;
  };
  amountRange?: {
    min?: number;
    max?: number;
  };
  search?: string; // Busca textual
}

// Resultado paginado
export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// Resposta de operação
export interface OperationResult<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  metadata?: {
    timestamp: Date;
    operation: string;
    executionTime?: number;
  };
}

// Status de sincronização com Mercado Pago
export type SyncStatus = 'pending' | 'synced' | 'failed' | 'conflict';

export { };
