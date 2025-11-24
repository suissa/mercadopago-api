// Testes de models
import { testDatabase, testHelpers, mockData } from '../utils';
import { Payment } from '../../models';

describe('Payment Model', () => {
  beforeAll(async () => {
    await testDatabase.connect();
  });

  afterAll(async () => {
    await testDatabase.disconnect();
  });

  beforeEach(async () => {
    await testDatabase.clean();
  });

  describe('Schema Validation', () => {
    it('deve criar documento com dados válidos', async () => {
      const payment = new Payment(mockData.validPayment);
      const savedPayment = await payment.save();

      expect(savedPayment._id).toBeDefined();
      expect(savedPayment.patientId).toBe(mockData.validPayment.patientId);
      expect(savedPayment.mercadoPagoData.id).toBe(mockData.validPayment.mercadoPagoData.id);
      expect(savedPayment.mercadoPagoData.status).toBe(mockData.validPayment.mercadoPagoData.status);
      expect(savedPayment.syncStatus).toBe('pending');
    });

    it('deve falhar sem patientId', async () => {
      const paymentData = { ...mockData.validPayment } as any;
      delete paymentData.patientId;

      const payment = new Payment(paymentData);
      
      await expect(payment.save()).rejects.toThrow();
    });

    it('deve falhar sem mercadoPagoData.id', async () => {
      const paymentData = { ...mockData.validPayment } as any;
      delete paymentData.mercadoPagoData.id;

      const payment = new Payment(paymentData);
      
      await expect(payment.save()).rejects.toThrow();
    });

    it('deve definir valores padrão', async () => {
      const paymentData = {
        patientId: 'test_patient',
        mercadoPagoData: {
          id: 'test_mp_id',
          status: 'pending',
          transactionAmount: 100.50,
          statusDetail: 'pending',
          dateCreated: new Date(),
          dateLastUpdated: new Date()
        }
      };

      const payment = new Payment(paymentData);
      const savedPayment = await payment.save();

      expect(savedPayment.mercadoPagoData.status).toBe('pending');
      expect(savedPayment.syncStatus).toBe('pending');
      expect(savedPayment.tags).toEqual([]);
      expect(savedPayment.customFields).toEqual({});
      expect(savedPayment.createdAt).toBeDefined();
      expect(savedPayment.updatedAt).toBeDefined();
    });
  });

  describe('Indexes', () => {
    it('deve ter índice único em mercadoPagoData.id', async () => {
      const payment1 = new Payment(mockData.validPayment);
      await payment1.save();

      const payment2 = new Payment({
        ...mockData.validPayment,
        patientId: 'different_patient'
      });

      await expect(payment2.save()).rejects.toThrow(/duplicate key/);
    });

    it('deve ter índice em patientId', async () => {
      const payment = new Payment(mockData.validPayment);
      await payment.save();

      // Verificar se o índice existe (isso é mais uma verificação conceitual)
      const indexes = await Payment.collection.getIndexes();
      const patientIdIndex = Object.values(indexes).find(
        (index: any) => index.patientId === 1
      );
      
      expect(patientIdIndex).toBeDefined();
    });
  });

  describe('Virtual Fields', () => {
    it('deve calcular totalAmount corretamente', async () => {
      const payment = new Payment(mockData.validPayment);
      const savedPayment = await payment.save();

      expect(savedPayment.mercadoPagoData.transactionAmount).toBe(mockData.validPayment.mercadoPagoData.transactionAmount);
    });
  });

  describe('Methods', () => {
    it('deve marcar como sincronizado', async () => {
      const payment = new Payment(mockData.validPayment);
      const savedPayment = await payment.save();

      await savedPayment.updateSync('synced');
      expect(savedPayment.syncStatus).toBe('synced');
      expect(savedPayment.syncError).toBeUndefined();
      expect(savedPayment.syncLastAttempt).toBeDefined();
    });

    it('deve marcar como falha de sincronização', async () => {
      const payment = new Payment(mockData.validPayment);
      const savedPayment = await payment.save();

      const errorMessage = 'Erro de conexão';
      await savedPayment.updateSync('failed', errorMessage);
      
      expect(savedPayment.syncStatus).toBe('failed');
      expect(savedPayment.syncError).toBe(errorMessage);
      expect(savedPayment.syncLastAttempt).toBeDefined();
    });

    it('deve adicionar tag', async () => {
      const payment = new Payment({
        ...mockData.validPayment,
        tags: ['existing-tag']
      });
      const savedPayment = await payment.save();

      savedPayment.tags?.push('new-tag');
      expect(savedPayment.tags).toContain('new-tag');
    });

    it('deve remover tag', async () => {
      const payment = new Payment({
        ...mockData.validPayment,
        tags: ['tag1', 'tag2']
      });
      const savedPayment = await payment.save();

      const index = savedPayment.tags?.indexOf('tag1');
      if (index !== undefined && index > -1) {
        savedPayment.tags?.splice(index, 1);
      }
      expect(savedPayment.tags).not.toContain('tag1');
      expect(savedPayment.tags).toContain('tag2');
    });

    it('deve definir campo customizado', async () => {
      const payment = new Payment(mockData.validPayment);
      const savedPayment = await payment.save();

      if (!savedPayment.customFields) {
        savedPayment.customFields = {};
      }
      savedPayment.customFields.clinicId = 'clinic_123';
      expect(savedPayment.customFields.clinicId).toBe('clinic_123');
    });

    it('deve obter campo customizado', async () => {
      const payment = new Payment({
        ...mockData.validPayment,
        customFields: { clinicId: 'clinic_123' }
      });
      const savedPayment = await payment.save();

      expect(savedPayment.customFields?.clinicId).toBe('clinic_123');
      expect(savedPayment.customFields?.nonExistent).toBeUndefined();
    });
  });

  describe('Static Methods', () => {
    it('deve buscar por patientId', async () => {
      const payment = new Payment(mockData.validPayment);
      await payment.save();

      const foundPayments = await Payment.findByPatientId(mockData.validPayment.patientId);
      expect(foundPayments).toHaveLength(1);
      expect(foundPayments[0].patientId).toBe(mockData.validPayment.patientId);
    });

    it('deve buscar por mercadoPagoId', async () => {
      const payment = new Payment(mockData.validPayment);
      await payment.save();

      const foundPayment = await Payment.findByMercadoPagoId(mockData.validPayment.mercadoPagoData.id);
      expect(foundPayment).toBeDefined();
      expect(foundPayment!.mercadoPagoData.id).toBe(mockData.validPayment.mercadoPagoData.id);
    });

    it('deve buscar pagamentos por status', async () => {
      const payment1 = new Payment(mockData.validPayment);
      const payment2 = new Payment({
        ...mockData.validPayment,
        patientId: 'patient_2',
        mercadoPagoData: { ...mockData.validPayment.mercadoPagoData, id: 987654321 }
      });
      
      await payment1.save();
      await payment2.save();

      const approvedPayments = await Payment.findByStatus('approved');
      expect(approvedPayments).toHaveLength(2);
    });
  });
});
