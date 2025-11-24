// Utilitários para testes
import mongoose from 'mongoose';

/**
 * Configuração do banco de dados para testes
 */
export const testDatabase = {
  async connect(): Promise<void> {
    const mongoUri = process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/payments_test';
    
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      } as any);
    }
  },

  async disconnect(): Promise<void> {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  },

  async cleanup(): Promise<void> {
    if (mongoose.connection.readyState !== 0) {
      const collections = mongoose.connection.collections;
      for (const key in collections) {
        await collections[key].deleteMany({});
      }
    }
  },

  async clean(): Promise<void> {
    return this.cleanup();
  },

  async drop(): Promise<void> {
    if (mongoose.connection.readyState !== 0 && mongoose.connection.db) {
      await mongoose.connection.db.dropDatabase();
    }
  }
};

/**
 * Helpers para testes
 */
export const testHelpers = {
  /**
   * Gera um ID de paciente aleatório
   */
  generatePatientId(): string {
    return `patient_${Math.random().toString(36).substr(2, 9)}`;
  },

  /**
   * Gera um ID do Mercado Pago aleatório
   */
  generateMercadoPagoId(): number {
    return Math.floor(Math.random() * 1000000000);
  },

  /**
   * Gera uma referência externa aleatória
   */
  generateExternalReference(): string {
    return `ref_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  },

  /**
   * Aguarda um tempo específico
   */
  async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  /**
   * Verifica se uma data está próxima de outra (tolerância de 5 segundos)
   */
  isDateClose(date1: Date, date2: Date, toleranceMs: number = 5000): boolean {
    return Math.abs(date1.getTime() - date2.getTime()) <= toleranceMs;
  },

  /**
   * Valida estrutura de resposta da API
   */
  validateApiResponse(response: any, expectedSuccess: boolean = true): void {
    expect(response).toHaveProperty('success');
    expect(response.success).toBe(expectedSuccess);
    expect(response).toHaveProperty('executionTime');
    expect(typeof response.executionTime).toBe('number');
    
    if (expectedSuccess) {
      expect(response).toHaveProperty('data');
    } else {
      expect(response).toHaveProperty('error');
      expect(typeof response.error).toBe('string');
    }
  },

  /**
   * Valida estrutura de pagamento
   */
  validatePaymentStructure(payment: any): void {
    expect(payment).toHaveProperty('id');
    expect(payment).toHaveProperty('patientId');
    expect(payment).toHaveProperty('mercadoPagoData');
    expect(payment).toHaveProperty('status');
    expect(payment).toHaveProperty('syncStatus');
    expect(payment).toHaveProperty('createdAt');
    expect(payment).toHaveProperty('updatedAt');
    
    // Verificar tipos
    expect(typeof payment.id).toBe('string');
    expect(typeof payment.patientId).toBe('string');
    expect(typeof payment.mercadoPagoData).toBe('object');
    expect(typeof payment.status).toBe('string');
    expect(typeof payment.syncStatus).toBe('string');
  },

  /**
   * Cria um pagamento de teste
   */
  async createTestPayment(overrides: any = {}): Promise<any> {
    const { createPaymentService } = await import('../../services');
    const paymentData = {
      ...mockData.validPayment,
      ...overrides
    };
    return await createPaymentService(paymentData);
  }
};

/**
 * Dados mock para testes
 */
export const mockData = {
  /**
   * Pagamento básico válido
   */
  validPayment: {
    patientId: 'patient_test_123',
    externalReference: 'ref_test_456',
    mercadoPagoData: {
      id: 123456789,
      status: 'approved' as any,
      statusDetail: 'accredited' as any,
      paymentMethodId: 'pix',
      paymentTypeId: 'account_money',
      transactionAmount: 100.50,
      currencyId: 'BRL',
      dateCreated: new Date('2024-01-01T10:00:00.000Z'),
      dateLastUpdated: new Date('2024-01-01T10:01:00.000Z'),
      dateApproved: new Date('2024-01-01T10:01:00.000Z'),
      liveMode: false,
      payer: {
        id: '789123456',
        email: 'teste@exemplo.com',
        identification: {
          type: 'CPF',
          number: '12345678901'
        }
      },
      pointOfInteraction: {
        transactionData: {
          qrCode: '00020126330014BR.GOV.BCB.PIX...',
          qrCodeBase64: 'iVBORw0KGgoAAAANSUhEUgAA...',
          ticketUrl: 'https://www.mercadopago.com.br/payments/123456789/ticket'
        }
      }
    },
    customFields: {
      clinicId: 'clinic_456',
      appointmentId: 'appt_789'
    },
    tags: ['test', 'pix']
  },

  /**
   * Dados de pagamento inválidos para testes de validação
   */
  invalidPayments: {
    missingPatientId: {
      externalReference: 'ref_test_456',
      mercadoPagoData: { 
        id: 123,
        status: 'approved' as any,
        statusDetail: 'accredited' as any,
        transactionAmount: 100.50,
        currencyId: 'BRL',
        dateCreated: new Date(),
        dateLastUpdated: new Date(),
        liveMode: false,
        payer: {
          id: '789123456',
          email: 'teste@exemplo.com',
          identification: {
            type: 'CPF',
            number: '12345678901'
          }
        }
      }
    },
    missingMercadoPagoData: {
      patientId: 'patient_test_123',
      externalReference: 'ref_test_456'
    },
    invalidMercadoPagoId: {
      patientId: 'patient_test_123',
      externalReference: 'ref_test_456',
      mercadoPagoData: {
        id: 999999999, // Adicionar ID para não dar erro de campo obrigatório
        status: 'approved' as any,
        statusDetail: 'accredited' as any,
        transactionAmount: 100.50,
        currencyId: 'BRL',
        dateCreated: new Date(),
        dateLastUpdated: new Date(),
        liveMode: false,
        payer: {
          id: '789123456',
          email: 'teste@exemplo.com',
          identification: {
            type: 'CPF',
            number: '12345678901'
          }
        }
      }
    }
  },

  /**
   * Dados para testes de atualização
   */
  updateData: {
    syncStatus: {
      syncStatus: 'synced',
      syncError: null
    },
    mercadoPagoData: {
      mercadoPagoData: {
        id: 123456789,
        status: 'approved' as any,
        status_detail: 'accredited',
        date_approved: '2024-01-01T10:01:00.000Z'
      }
    },
    customFields: {
      customFields: {
        processedBy: 'webhook',
        processedAt: new Date().toISOString()
      }
    }
  },

  /**
   * Filtros para testes de listagem
   */
  listFilters: {
    byPatient: { patientId: 'patient_test_123' },
    byStatus: { status: 'approved' },
    byPaymentMethod: { paymentMethod: 'pix' },
    byDateRange: {
      startDate: '2024-01-01',
      endDate: '2024-12-31'
    },
    byAmountRange: {
      minAmount: '50.00',
      maxAmount: '200.00'
    },
    withPagination: {
      page: '1',
      limit: '10',
      sortBy: 'createdAt',
      sortOrder: 'desc'
    }
  }
};
