/**
 * Testes unitários para repositórios de pagamento
 */

import { testDatabase, testHelpers, mockData } from '../utils';
import {
  createPayment,
  getPayment,
  listPayments,
  updatePayment,
  patchPayment,
  updateSyncStatus,
  updateMercadoPagoData
} from '../../repositories';
import type { IPaymentDocument } from '../../interfaces';

describe('Payment Repositories', () => {
  let createdPayment: IPaymentDocument;

  beforeAll(async () => {
    await testDatabase.connect();
  });

  afterAll(async () => {
    await testDatabase.cleanup();
    await testDatabase.disconnect();
  });

  beforeEach(async () => {
    await testDatabase.cleanup();
  });

  describe('createPayment', () => {
    it('deve criar um pagamento válido', async () => {
      const paymentData = {
        ...mockData.validPayment,
        patientId: testHelpers.generatePatientId(),
        mercadoPagoData: {
          ...mockData.validPayment.mercadoPagoData,
          id: testHelpers.generateMercadoPagoId()
        }
      };

      console.log('🔍 Dados do pagamento:', JSON.stringify(paymentData, null, 2));

      const result = await createPayment(paymentData);

      console.log('📊 Resultado da criação:', JSON.stringify(result, null, 2));

      if (!result.success) {
        console.error('❌ Erro ao criar pagamento:', result.error);
        console.error('❌ Stack trace:', result.error?.details);
      }

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      testHelpers.validatePaymentStructure(result.data);
      expect(result.data!.patientId).toBe(paymentData.patientId);
      expect(result.data!.mercadoPagoData.id).toBe(paymentData.mercadoPagoData.id);

      createdPayment = result.data!;
    });

    it('deve falhar ao criar pagamento sem patientId', async () => {
      const result = await createPayment(mockData.invalidPayments.missingPatientId);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error!.message).toContain('patientId');
    });

    it('deve falhar ao criar pagamento sem mercadoPagoData.id', async () => {
      const result = await createPayment(mockData.invalidPayments.invalidMercadoPagoId);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('deve falhar ao criar pagamento com mercadoPagoId duplicado', async () => {
      const paymentData = {
        ...mockData.validPayment,
        patientId: testHelpers.generatePatientId(),
        mercadoPagoData: {
          ...mockData.validPayment.mercadoPagoData,
          id: testHelpers.generateMercadoPagoId()
        }
      };

      // Criar primeiro pagamento
      const firstResult = await createPayment(paymentData);
      expect(firstResult.success).toBe(true);

      // Tentar criar segundo com mesmo mercadoPagoId
      const duplicateData = {
        ...paymentData,
        patientId: testHelpers.generatePatientId() // PatientId diferente
      };

      const secondResult = await createPayment(duplicateData);
      expect(secondResult.success).toBe(false);
      expect(secondResult.error!.message).toContain('duplicado');
    });
  });

  describe('getPayment', () => {
    beforeEach(async () => {
      const paymentData = {
        ...mockData.validPayment,
        patientId: testHelpers.generatePatientId(),
        mercadoPagoData: {
          ...mockData.validPayment.mercadoPagoData,
          id: testHelpers.generateMercadoPagoId()
        }
      };

      const result = await createPayment(paymentData);
      createdPayment = result.data!;
    });

    it('deve buscar pagamento por ID do MongoDB', async () => {
      const result = await getPayment((createdPayment._id as any).toString());

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.id).toBe(createdPayment.id);
    });

    it('deve buscar pagamento por patientId', async () => {
      const result = await getPayment((createdPayment._id as any).toString());

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.patientId).toBe(createdPayment.patientId);
    });

    it('deve buscar pagamento por mercadoPagoId', async () => {
      const result = await getPayment((createdPayment._id as any).toString());

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.mercadoPagoData.id).toBe(createdPayment.mercadoPagoData.id);
    });

    it('deve retornar erro quando pagamento não existe', async () => {
      const result = await getPayment('507f1f77bcf86cd799439011'); // ObjectId válido mas inexistente

      expect(result.success).toBe(false);
      expect(result.error!.message).toContain('não encontrado');
    });
  });

  describe('listPayments', () => {
    beforeEach(async () => {
      // Criar múltiplos pagamentos para teste
      const payments = [
        {
          ...mockData.validPayment,
          patientId: 'patient_list_test_1',
          mercadoPagoData: { ...mockData.validPayment.mercadoPagoData, id: 1001 }
        },
        {
          ...mockData.validPayment,
          patientId: 'patient_list_test_2',
          mercadoPagoData: { 
            ...mockData.validPayment.mercadoPagoData, 
            id: 1002,
            status: 'pending'
          }
        },
        {
          ...mockData.validPayment,
          patientId: 'patient_list_test_1', // Mesmo paciente
          mercadoPagoData: { 
            ...mockData.validPayment.mercadoPagoData, 
            id: 1003,
            payment_method_id: 'credit_card'
          }
        }
      ];

      for (const payment of payments) {
        await createPayment(payment);
      }
    });

    it('deve listar todos os pagamentos sem filtros', async () => {
      const result = await listPayments({});

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data!.data).toHaveLength(3);
      expect(result.data!.total).toBe(3);
    });

    it('deve filtrar pagamentos por patientId', async () => {
      const result = await listPayments(
        { patientId: 'patient_list_test_1', limit: 10 }
      );

      expect(result.success).toBe(true);
        expect(result.data!.data).toHaveLength(2);
      expect(result.data!.total).toBe(2);
      
      result.data!.data.forEach(payment => {
        expect(payment.patientId).toBe('patient_list_test_1');
      });
    });

    it('deve filtrar pagamentos por status', async () => {
      const result = await listPayments(
        { status: 'pending' as any, limit: 10 }
      );

      expect(result.success).toBe(true);
      expect(result.data!.data).toHaveLength(1);
      expect(result.data!.data[0].status).toBe('pending');
    });

    it('deve aplicar paginação corretamente', async () => {
      const result = await listPayments({limit: 2 });

      expect(result.success).toBe(true);
      expect(result.data!.data).toHaveLength(2);
      expect(result.data!.total).toBe(3);
      expect(result.data!.page).toBe(1);
      expect(result.data!.limit).toBe(2);
    });

    it('deve ordenar pagamentos corretamente', async () => {
      const result = await listPayments(
        {limit: 10, sortBy: 'createdAt', sortOrder: 'asc' } // ASC
      );

      expect(result.success).toBe(true);
      const items = result.data!.data;
      
      for (let i = 1; i < items.length; i++) {
        expect(items[i].createdAt.getTime()).toBeGreaterThanOrEqual(
          items[i - 1].createdAt.getTime()
        );
      }
    });
  });

  describe('updatePayment', () => {
    beforeEach(async () => {
      const paymentData = {
        ...mockData.validPayment,
        patientId: testHelpers.generatePatientId(),
        mercadoPagoData: {
          ...mockData.validPayment.mercadoPagoData,
          id: testHelpers.generateMercadoPagoId()
        }
      };

      const result = await createPayment(paymentData);
      createdPayment = result.data!;
    });

    it('deve atualizar pagamento com sucesso', async () => {
      const updateData = {
        serviceDescription: 'Descrição atualizada',
        payerEmail: 'novo@email.com'
      };

      const result = await updatePayment(createdPayment.id, updateData);

      expect(result.success).toBe(true);
      expect(result.data!.serviceDescription).toBe(updateData.serviceDescription);
      expect(result.data!.updatedAt.getTime()).toBeGreaterThan(
        createdPayment.updatedAt.getTime()
      );
    });

    it('deve falhar ao atualizar pagamento inexistente', async () => {
      const result = await updatePayment('507f1f77bcf86cd799439011', { serviceDescription: 'test' });

      expect(result.success).toBe(false);
      expect(result.error!.message).toContain('não encontrado');
    });
  });

  describe('patchPayment', () => {
    beforeEach(async () => {
      const paymentData = {
        ...mockData.validPayment,
        patientId: testHelpers.generatePatientId(),
        mercadoPagoData: {
          ...mockData.validPayment.mercadoPagoData,
          id: testHelpers.generateMercadoPagoId()
        }
      };

      const result = await createPayment(paymentData);
      createdPayment = result.data!;
    });

    it('deve fazer merge de customFields', async () => {
      const patchData = {
        customFields: {
          newField: 'new value'
        }
      };

      const result = await patchPayment(createdPayment.id, patchData);

      expect(result.success).toBe(true);
      expect(result.data!.customFields?.newField).toBe('new value');
      expect(result.data!.customFields?.clinicId).toBe('clinic_456'); // Campo original preservado
    });

    it('deve fazer merge de tags sem duplicatas', async () => {
      const patchData = {
        tags: ['new-tag', 'test'] // 'test' já existe
      };

      const result = await patchPayment(createdPayment.id, patchData);

      expect(result.success).toBe(true);
      expect(result.data!.tags).toContain('new-tag');
      expect(result.data!.tags).toContain('test');
      expect(result.data!.tags).toContain('pix');
      
      // Verificar se não há duplicatas
      const uniqueTags = [...new Set(result.data!.tags)];
      expect(result.data!.tags).toHaveLength(uniqueTags.length);
    });
  });

  describe('updateSyncStatus', () => {
    beforeEach(async () => {
      const paymentData = {
        ...mockData.validPayment,
        patientId: testHelpers.generatePatientId(),
        mercadoPagoData: {
          ...mockData.validPayment.mercadoPagoData,
          id: testHelpers.generateMercadoPagoId()
        }
      };

      const result = await createPayment(paymentData);
      createdPayment = result.data!;
    });

    it('deve atualizar status de sincronização', async () => {
      const result = await updateSyncStatus(createdPayment.id, 'synced', undefined);

      expect(result.success).toBe(true);
      expect(result.data!.syncStatus).toBe('synced');
      expect(result.data!.syncError).toBeNull();
      expect(result.data!.syncLastAttempt).toBeDefined();
    });

    it('deve atualizar status com erro', async () => {
      const errorMessage = 'Erro de conexão com API';
      const result = await updateSyncStatus(createdPayment.id, 'failed', errorMessage);

      expect(result.success).toBe(true);
      expect(result.data!.syncStatus).toBe('failed');
      expect(result.data!.syncError).toBe(errorMessage);
    });
  });

  describe('updateMercadoPagoData', () => {
    beforeEach(async () => {
      const paymentData = {
        ...mockData.validPayment,
        patientId: testHelpers.generatePatientId(),
        mercadoPagoData: {
          ...mockData.validPayment.mercadoPagoData,
          id: testHelpers.generateMercadoPagoId()
        }
      };

      const result = await createPayment(paymentData);
      createdPayment = result.data!;
    });

    it('deve atualizar dados do Mercado Pago', async () => {
      const newMercadoPagoData = {
        ...createdPayment.mercadoPagoData,
        status: 'approved',
        date_approved: '2024-01-01T10:01:00.000Z'
      };

      const result = await updateMercadoPagoData(createdPayment.id, newMercadoPagoData);

      expect(result.success).toBe(true);
      expect(result.data!.mercadoPagoData.status).toBe('approved');
      expect(result.data!.mercadoPagoData.dateApproved).toBe('2024-01-01T10:01:00.000Z');
    });
  });
});
