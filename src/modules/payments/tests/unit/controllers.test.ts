// Testes de controllers
import { testDatabase, testHelpers, mockData } from '../utils';
import { 
  createPaymentController,
  getPaymentController,
  listPaymentsController,
  updatePaymentController
} from '../../controllers';

describe('Payment Controllers', () => {
  beforeAll(async () => {
    await testDatabase.connect();
  });

  afterAll(async () => {
    await testDatabase.disconnect();
  });

  beforeEach(async () => {
    await testDatabase.clean();
  });

  describe('createPaymentController', () => {
    it('deve criar pagamento com dados válidos', async () => {
      const mockRequest = {
        body: mockData.validPayment
      } as any;

      const mockReply = {
        status: jest.fn().mockReturnThis(),
        send: jest.fn()
      } as any;

      await createPaymentController(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(201);
      expect(mockReply.send).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.any(Object)
        })
      );
    });

    it('deve retornar erro com dados inválidos', async () => {
      const mockRequest = {
        body: { patientId: 'test' } // Dados incompletos
      } as any;

      const mockReply = {
        status: jest.fn().mockReturnThis(),
        send: jest.fn()
      } as any;

      await createPaymentController(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.any(String)
        })
      );
    });
  });

  describe('getPaymentController', () => {
    let createdPayment: any;

    beforeEach(async () => {
      const result = await testHelpers.createTestPayment();
      createdPayment = result.data;
    });

    it('deve buscar pagamento por ID', async () => {
      const mockRequest = {
        params: { id: createdPayment._id.toString() }
      } as any;

      const mockReply = {
        status: jest.fn().mockReturnThis(),
        send: jest.fn()
      } as any;

      await getPaymentController(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.any(Object)
        })
      );
    });

    it('deve retornar erro para ID inválido', async () => {
      const mockRequest = {
        params: { id: 'invalid-id' }
      } as any;

      const mockReply = {
        status: jest.fn().mockReturnThis(),
        send: jest.fn()
      } as any;

      await getPaymentController(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.any(String)
        })
      );
    });
  });

  describe('listPaymentsController', () => {
    beforeEach(async () => {
      await testHelpers.createTestPayment();
      await testHelpers.createTestPayment({ patientId: 'patient_2' });
    });

    it('deve listar pagamentos', async () => {
      const mockRequest = {
        query: { page: '1', limit: '10' }
      } as any;

      const mockReply = {
        status: jest.fn().mockReturnThis(),
        send: jest.fn()
      } as any;

      await listPaymentsController(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.any(Array),
          pagination: expect.any(Object)
        })
      );
    });

    it('deve filtrar por patientId', async () => {
      const mockRequest = {
        query: { patientId: 'patient_2' }
      } as any;

      const mockReply = {
        status: jest.fn().mockReturnThis(),
        send: jest.fn()
      } as any;

      await listPaymentsController(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.arrayContaining([
            expect.objectContaining({ patientId: 'patient_2' })
          ])
        })
      );
    });
  });

  describe('updatePaymentController', () => {
    let createdPayment: any;

    beforeEach(async () => {
      const result = await testHelpers.createTestPayment();
      createdPayment = result.data;
    });

    it('deve atualizar pagamento', async () => {
      const updateData = {
        description: 'Nova descrição',
        payerEmail: 'novo@email.com'
      };

      const mockRequest = {
        params: { id: createdPayment._id.toString() },
        body: updateData
      } as any;

      const mockReply = {
        status: jest.fn().mockReturnThis(),
        send: jest.fn()
      } as any;

      await updatePaymentController(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining(updateData)
        })
      );
    });

    it('deve retornar erro para ID inválido', async () => {
      const mockRequest = {
        params: { id: 'invalid-id' },
        body: { description: 'test' }
      } as any;

      const mockReply = {
        status: jest.fn().mockReturnThis(),
        send: jest.fn()
      } as any;

      await updatePaymentController(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.any(String)
        })
      );
    });
  });
});
