/**
 * Testes de integração para API de pagamentos
 */

import Fastify, { FastifyInstance } from 'fastify';
import { testDatabase, testHelpers, mockData } from '../utils';
import { paymentRoutes } from '../../routers/payment';

describe('Payment API Integration', () => {
  let fastify: FastifyInstance;
  let createdPaymentId: string;

  beforeAll(async () => {
    await testDatabase.connect();

    // Configurar servidor de teste
    fastify = Fastify({ logger: false });
    await fastify.register(paymentRoutes, { prefix: '/api/v1' });
    await fastify.ready();
  });

  afterAll(async () => {
    await testDatabase.cleanup();
    await testDatabase.disconnect();
    await fastify.close();
  });

  beforeEach(async () => {
    await testDatabase.cleanup();
  });

  describe('POST /api/v1/payments', () => {
    it('deve criar um pagamento válido', async () => {
      const paymentData = {
        ...mockData.validPayment,
        patientId: testHelpers.generatePatientId(),
        mercadoPagoData: {
          ...mockData.validPayment.mercadoPagoData,
          id: testHelpers.generateMercadoPagoId()
        }
      };

      const response = await fastify.inject({
        method: 'POST',
        url: '/api/v1/payments',
        payload: paymentData
      });

      expect(response.statusCode).toBe(201);
      
      const body = JSON.parse(response.body);
      testHelpers.validateApiResponse(body, true);
      testHelpers.validatePaymentStructure(body.data);
      
      expect(body.data.patientId).toBe(paymentData.patientId);
      expect(body.message).toContain('criado com sucesso');

      createdPaymentId = body.data.id;
    });

    it('deve retornar erro 400 para dados inválidos', async () => {
      const response = await fastify.inject({
        method: 'POST',
        url: '/api/v1/payments',
        payload: mockData.invalidPayments.missingPatientId
      });

      expect(response.statusCode).toBe(400);
      
      const body = JSON.parse(response.body);
      testHelpers.validateApiResponse(body, false);
      expect(body.error).toContain('patientId');
    });

    it('deve validar limite de campos obrigatórios', async () => {
      const response = await fastify.inject({
        method: 'POST',
        url: '/api/v1/payments',
        payload: mockData.invalidPayments.missingMercadoPagoData
      });

      expect(response.statusCode).toBe(400);
      
      const body = JSON.parse(response.body);
      testHelpers.validateApiResponse(body, false);
    });
  });

  describe('POST /api/v1/payments/batch', () => {
    it('deve criar múltiplos pagamentos válidos', async () => {
      const payments = [
        {
          ...mockData.validPayment,
          patientId: testHelpers.generatePatientId(),
          mercadoPagoData: { ...mockData.validPayment.mercadoPagoData, id: testHelpers.generateMercadoPagoId() }
        },
        {
          ...mockData.validPayment,
          patientId: testHelpers.generatePatientId(),
          mercadoPagoData: { ...mockData.validPayment.mercadoPagoData, id: testHelpers.generateMercadoPagoId() }
        }
      ];

      const response = await fastify.inject({
        method: 'POST',
        url: '/api/v1/payments/batch',
        payload: { payments }
      });

      expect(response.statusCode).toBe(201);
      
      const body = JSON.parse(response.body);
      testHelpers.validateApiResponse(body, true);
      
      expect(body.data.created).toHaveLength(2);
      expect(body.data.errors).toHaveLength(0);
      expect(body.data.successful).toBe(2);
      expect(body.data.failed).toBe(0);
    });

    it('deve retornar status 207 quando alguns pagamentos falham', async () => {
      const payments = [
        {
          ...mockData.validPayment,
          patientId: testHelpers.generatePatientId(),
          mercadoPagoData: { ...mockData.validPayment.mercadoPagoData, id: testHelpers.generateMercadoPagoId() }
        },
        mockData.invalidPayments.missingPatientId // Este deve falhar
      ];

      const response = await fastify.inject({
        method: 'POST',
        url: '/api/v1/payments/batch',
        payload: { payments }
      });

      expect(response.statusCode).toBe(207); // Multi-Status
      
      const body = JSON.parse(response.body);
      expect(body.data.created).toHaveLength(1);
      expect(body.data.errors).toHaveLength(1);
      expect(body.data.successful).toBe(1);
      expect(body.data.failed).toBe(1);
    });

    it('deve rejeitar lotes com mais de 100 pagamentos', async () => {
      const payments = Array(101).fill(null).map(() => ({
        ...mockData.validPayment,
        patientId: testHelpers.generatePatientId(),
        mercadoPagoData: { ...mockData.validPayment.mercadoPagoData, id: testHelpers.generateMercadoPagoId() }
      }));

      const response = await fastify.inject({
        method: 'POST',
        url: '/api/v1/payments/batch',
        payload: { payments }
      });

      expect(response.statusCode).toBe(400);
      
      const body = JSON.parse(response.body);
      testHelpers.validateApiResponse(body, false);
      expect(body.error).toContain('100');
    });
  });

  describe('GET /api/v1/payments/:id', () => {
    beforeEach(async () => {
      // Criar um pagamento para teste
      const paymentData = {
        ...mockData.validPayment,
        patientId: testHelpers.generatePatientId(),
        mercadoPagoData: {
          ...mockData.validPayment.mercadoPagoData,
          id: testHelpers.generateMercadoPagoId()
        }
      };

      const response = await fastify.inject({
        method: 'POST',
        url: '/api/v1/payments',
        payload: paymentData
      });

      createdPaymentId = JSON.parse(response.body).data.id;
    });

    it('deve buscar pagamento por ID', async () => {
      const response = await fastify.inject({
        method: 'GET',
        url: `/api/v1/payments/${createdPaymentId}`
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      testHelpers.validateApiResponse(body, true);
      testHelpers.validatePaymentStructure(body.data);
      
      expect(body.data.id).toBe(createdPaymentId);
    });

    it('deve retornar 404 para ID inexistente', async () => {
      const response = await fastify.inject({
        method: 'GET',
        url: '/api/v1/payments/507f1f77bcf86cd799439011' // ObjectId válido mas inexistente
      });

      expect(response.statusCode).toBe(404);
      
      const body = JSON.parse(response.body);
      testHelpers.validateApiResponse(body, false);
      expect(body.error).toContain('não encontrado');
    });

    it('deve retornar 400 para ID inválido', async () => {
      const response = await fastify.inject({
        method: 'GET',
        url: '/api/v1/payments/invalid-id'
      });

      expect(response.statusCode).toBe(400);
      
      const body = JSON.parse(response.body);
      testHelpers.validateApiResponse(body, false);
      expect(body.error).toContain('ID inválido');
    });
  });

  describe('GET /api/v1/payments', () => {
    beforeEach(async () => {
      // Criar múltiplos pagamentos para teste
      const payments = [
        {
          ...mockData.validPayment,
          patientId: 'patient_list_api_1',
          mercadoPagoData: { ...mockData.validPayment.mercadoPagoData, id: 2001 }
        },
        {
          ...mockData.validPayment,
          patientId: 'patient_list_api_2',
          mercadoPagoData: { 
            ...mockData.validPayment.mercadoPagoData, 
            id: 2002,
            status: 'pending'
          }
        },
        {
          ...mockData.validPayment,
          patientId: 'patient_list_api_1',
          mercadoPagoData: { 
            ...mockData.validPayment.mercadoPagoData, 
            id: 2003
          }
        }
      ];

      for (const payment of payments) {
        await fastify.inject({
          method: 'POST',
          url: '/api/v1/payments',
          payload: payment
        });
      }
    });

    it('deve listar todos os pagamentos', async () => {
      const response = await fastify.inject({
        method: 'GET',
        url: '/api/v1/payments'
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      testHelpers.validateApiResponse(body, true);
      
      expect(Array.isArray(body.data)).toBe(true);
      expect(body.data.length).toBe(3);
      expect(body.pagination.total).toBe(3);
    });

    it('deve filtrar por patientId', async () => {
      const response = await fastify.inject({
        method: 'GET',
        url: '/api/v1/payments?patientId=patient_list_api_1'
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.data.length).toBe(2);
      
      body.data.forEach((payment: any) => {
        expect(payment.patientId).toBe('patient_list_api_1');
      });
    });

    it('deve aplicar paginação', async () => {
      const response = await fastify.inject({
        method: 'GET',
        url: '/api/v1/payments?page=1&limit=2'
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.data.length).toBe(2);
      expect(body.pagination.page).toBe(1);
      expect(body.pagination.limit).toBe(2);
      expect(body.pagination.total).toBe(3);
      expect(body.pagination.totalPages).toBe(2);
    });

    it('deve validar parâmetros de paginação', async () => {
      const response = await fastify.inject({
        method: 'GET',
        url: '/api/v1/payments?page=0&limit=101' // Page inválida e limit acima do máximo
      });

      expect(response.statusCode).toBe(400);
      
      const body = JSON.parse(response.body);
      testHelpers.validateApiResponse(body, false);
    });
  });

  describe('PATCH /api/v1/payments/:id', () => {
    beforeEach(async () => {
      const paymentData = {
        ...mockData.validPayment,
        patientId: testHelpers.generatePatientId(),
        mercadoPagoData: {
          ...mockData.validPayment.mercadoPagoData,
          id: testHelpers.generateMercadoPagoId()
        }
      };

      const response = await fastify.inject({
        method: 'POST',
        url: '/api/v1/payments',
        payload: paymentData
      });

      createdPaymentId = JSON.parse(response.body).data.id;
    });

    it('deve atualizar pagamento parcialmente', async () => {
      const updateData = {
        description: 'Nova descrição',
        customFields: {
          newField: 'novo valor'
        }
      };

      const response = await fastify.inject({
        method: 'PATCH',
        url: `/api/v1/payments/${createdPaymentId}`,
        payload: updateData
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      testHelpers.validateApiResponse(body, true);
      
      expect(body.data.description).toBe(updateData.description);
      expect(body.data.customFields.newField).toBe('novo valor');
      expect(body.message).toContain('atualizado parcialmente');
    });
  });

  describe('PATCH /api/v1/payments/:id/sync', () => {
    beforeEach(async () => {
      const paymentData = {
        ...mockData.validPayment,
        patientId: testHelpers.generatePatientId(),
        mercadoPagoData: {
          ...mockData.validPayment.mercadoPagoData,
          id: testHelpers.generateMercadoPagoId()
        }
      };

      const response = await fastify.inject({
        method: 'POST',
        url: '/api/v1/payments',
        payload: paymentData
      });

      createdPaymentId = JSON.parse(response.body).data.id;
    });

    it('deve atualizar status de sincronização', async () => {
      const response = await fastify.inject({
        method: 'PATCH',
        url: `/api/v1/payments/${createdPaymentId}/sync`,
        payload: {
          syncStatus: 'synced'
        }
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      testHelpers.validateApiResponse(body, true);
      
      expect(body.data.syncStatus).toBe('synced');
      expect(body.message).toContain('Status de sincronização atualizado');
    });

    it('deve validar valores de syncStatus', async () => {
      const response = await fastify.inject({
        method: 'PATCH',
        url: `/api/v1/payments/${createdPaymentId}/sync`,
        payload: {
          syncStatus: 'invalid-status'
        }
      });

      expect(response.statusCode).toBe(400);
      
      const body = JSON.parse(response.body);
      testHelpers.validateApiResponse(body, false);
      expect(body.error).toContain('syncStatus deve ser um dos valores');
    });
  });

  describe('GET /api/v1/payments/health', () => {
    it('deve retornar status de saúde', async () => {
      const response = await fastify.inject({
        method: 'GET',
        url: '/api/v1/payments/health'
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.message).toContain('funcionando');
      expect(body).toHaveProperty('timestamp');
      expect(body).toHaveProperty('version');
    });
  });
});
