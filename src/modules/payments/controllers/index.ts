// Exporta todos os controllers do módulo de pagamentos
export { 
  createPaymentController,
  createMultiplePaymentsController 
} from './create';
export { 
  getPaymentController,
  getPaymentByPatientController,
  getPaymentByMercadoPagoIdController 
} from './get';
export { 
  listPaymentsController,
  listPaymentsByPatientController 
} from './list';
export { 
  updatePaymentController,
  patchPaymentController,
  updateSyncStatusController,
  updateMercadoPagoDataController 
} from './update';

// Tipos para os controllers
export interface ControllerResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  executionTime?: number;
}

export interface ControllerRequestWithId {
  id: string;
}

export interface ControllerListQuery {
  page?: string;
  limit?: string;
  sortBy?: string;
  sortOrder?: string;
  patientId?: string;
  status?: string;
  paymentMethod?: string;
  mercadoPagoId?: string;
  externalReference?: string;
  syncStatus?: string;
  startDate?: string;
  endDate?: string;
  minAmount?: string;
  maxAmount?: string;
  search?: string;
}
