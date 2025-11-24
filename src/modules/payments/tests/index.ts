// Exporta todos os testes do módulo de pagamentos
export * from './unit';
export * from './integration';
export * from './utils';

// Configuração global para testes
export const testConfig = {
  database: {
    url: process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/payments_test',
    options: {
      useNewUrlParser: true,
      useUnifiedTopology: true
    }
  },
  server: {
    port: 3001,
    host: '127.0.0.1'
  },
  mercadoPago: {
    accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN_TEST || 'TEST-123',
    publicKey: process.env.MERCADOPAGO_PUBLIC_KEY_TEST || 'TEST-456'
  },
  timeout: 30000 // 30 segundos
};
