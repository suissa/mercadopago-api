// Exporta todos os routers e middleware do módulo de pagamentos
export { paymentRoutes } from './payment';
export { paymentMiddleware } from './middleware';

// Tipos para os routers
export interface RouteConfig {
  prefix: string;
  middleware?: string[];
  authentication?: boolean;
  rateLimit?: {
    max: number;
    timeWindow: string;
  };
}

export const PAYMENT_ROUTES_CONFIG: RouteConfig = {
  prefix: '/api/v1/payments',
  middleware: ['logger', 'cors'],
  authentication: true,
  rateLimit: {
    max: 100,
    timeWindow: '1 minute'
  }
};
