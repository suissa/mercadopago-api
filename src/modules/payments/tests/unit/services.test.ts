// Testes de services
import { testDatabase, testHelpers, mockData } from '../utils';
import { 
  createPaymentService, 
  getPaymentService, 
  listPaymentsService, 
  updatePaymentService 
} from '../../services';

describe('Payment Services', () => {
  beforeAll(async () => {
    await testDatabase.connect();
  });

  afterAll(async () => {
    await testDatabase.disconnect();
  });

  beforeEach(async () => {
    await testDatabase.clean();
  });

  describe('createPaymentService', () => {
    it('deve criar um pagamento válido', async () => {
      const paymentData = mockData.validPayment;
      const result = await createPaymentService(paymentData);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.patientId).toBe(paymentData.patientId);
      expect(result.data!.mercadoPagoData.id).toBe(paymentData.mercadoPagoData.id);
    });

    it('deve falhar ao criar pagamento sem patientId', async () => {
      const paymentData = { ...mockData.validPayment } as any;
      delete paymentData.patientId;

      const result = await createPaymentService(paymentData);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error!.message).toContain('patientId');
    });
  });

  describe('getPaymentService', () => {
    let createdPayment: any;

    beforeEach(async () => {
      const result = await createPaymentService(mockData.validPayment);
      createdPayment = result.data;
    });

    it('deve buscar pagamento por ID', async () => {
      const result = await getPaymentService(createdPayment._id);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect((result.data as any)._id.toString()).toBe(createdPayment._id.toString());
    });

    it('deve retornar erro quando pagamento não existe', async () => {
      const result = await getPaymentService('507f1f77bcf86cd799439011');

      expect(result.success).toBe(false);
      expect(result.error!.message).toContain('não encontrado');
    });
  });

  describe('listPaymentsService', () => {
    beforeEach(async () => {
      await createPaymentService(mockData.validPayment);
      await createPaymentService({ ...mockData.validPayment, patientId: 'patient_2' });
    });

    it('deve listar todos os pagamentos', async () => {
      const result = await listPaymentsService({});

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.items).toHaveLength(2);
      expect(result.data!.total).toBe(2);
    });

    it('deve filtrar por patientId', async () => {
      const result = await listPaymentsService({ patientId: 'patient_2' });

      expect(result.success).toBe(true);
      expect(result.data!.items).toHaveLength(1);
      expect(result.data!.items[0].patientId).toBe('patient_2');
    });
  });

  describe('updatePaymentService', () => {
    let createdPayment: any;

    beforeEach(async () => {
      const result = await createPaymentService(mockData.validPayment);
      createdPayment = result.data;
    });

    it('deve atualizar pagamento com sucesso', async () => {
      const updateData = {
        serviceDescription: 'Nova descrição',
        notes: 'Notas atualizadas'
      };

      const result = await updatePaymentService(createdPayment._id, updateData);

      expect(result.success).toBe(true);
      expect(result.data!.serviceDescription).toBe(updateData.serviceDescription);
      expect(result.data!.notes).toBe(updateData.notes);
    });

    it('deve falhar ao atualizar pagamento inexistente', async () => {
      const result = await updatePaymentService('507f1f77bcf86cd799439011', {});

      expect(result.success).toBe(false);
      expect(result.error!.message).toContain('não encontrado');
    });
  });
});
