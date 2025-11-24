export interface PixPaymentRequest {
  transaction_amount: number;
  description: string;
  payment_method_id: 'pix';
  payer: {
    email: string;
    first_name?: string;
    last_name?: string;
    identification?: {
      type: string;
      number: string;
    };
  };
  external_reference?: string;
  notification_url?: string;
  patient_id: string;
}

export interface CreditCardPaymentRequest {
  transaction_amount: number;
  token: string;
  description: string;
  installments: number;
  payment_method_id: string;
  issuer_id?: string;
  payer: {
    email: string;
    identification?: {
      type: string;
      number: string;
    };
  };
  external_reference?: string;
  notification_url?: string;
  patient_id?: string;
  form_id?: string;
}

export interface PaymentResponse {
  id: number;
  status: 'pending' | 'approved' | 'authorized' | 'in_process' | 'in_mediation' | 'rejected' | 'cancelled' | 'refunded' | 'charged_back';
  status_detail: string;
  currency_id: string;
  description: string;
  date_created: string;
  date_approved?: string;
  date_last_updated: string;
  money_release_date?: string;
  payment_method_id: string;
  payment_type_id: string;
  transaction_amount: number;
  transaction_amount_refunded: number;
  coupon_amount: number;
  differential_pricing_id?: number;
  financing_group?: string;
  deduction_schema?: string;
  installments: number;
  transaction_details: {
    net_received_amount: number;
    total_paid_amount: number;
    overpaid_amount: number;
    external_resource_url?: string;
    installment_amount?: number;
    financial_institution?: string;
    payment_method_reference_id?: string;
    payable_deferral_period?: string;
    acquirer_reference?: string;
  };
  fee_details: Array<{
    type: string;
    amount: number;
    fee_payer: string;
  }>;
  charges_details: Array<{
    id: string;
    name: string;
    type: string;
    accounts: {
      from: string;
      to: string;
    };
    client_id: number;
    date_created: string;
    last_updated: string;
  }>;
  captured: boolean;
  binary_mode: boolean;
  live_mode: boolean;
  order: {};
  external_reference?: string;
  statement_descriptor?: string;
  notification_url?: string;
  refunds: Array<any>;
  additional_info: {
    items?: Array<{
      id: string;
      title: string;
      description?: string;
      picture_url?: string;
      category_id?: string;
      quantity: number;
      unit_price: number;
    }>;
    payer?: {
      first_name?: string;
      last_name?: string;
      phone?: {
        area_code?: string;
        number?: string;
      };
      address?: {
        street_name?: string;
        street_number?: number;
        zip_code?: string;
      };
      registration_date?: string;
    };
    shipments?: {
      receiver_address?: {
        zip_code?: string;
        state_name?: string;
        city_name?: string;
        street_name?: string;
        street_number?: number;
      };
    };
  };
  payer: {
    type?: string;
    id?: string;
    email?: string;
    identification?: {
      type: string;
      number: string;
    };
    phone?: {
      area_code?: string;
      number?: string;
      extension?: string;
    };
    first_name?: string;
    last_name?: string;
    entity_type?: string;
  };
  payment_method: {
    id: string;
    type: string;
    issuer_id?: string;
  };
  point_of_interaction?: {
    type: string;
    business_info?: {
      unit: string;
      sub_unit: string;
    };
    location?: {
      state_id: string;
      source: string;
    };
    application_data?: {
      name: string;
      version: string;
    };
    transaction_data?: {
      qr_code?: string;
      qr_code_base64?: string;
      ticket_url?: string;
    };
  };
}

export interface PaymentError {
  message: string;
  error: string;
  status: number;
  cause?: Array<{
    code: string;
    description: string;
    data?: string;
  }>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: PaymentError;
}
