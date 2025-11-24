import { getPayment } from '../repositories';
import type { OperationResult } from '../types';
import type { IPaymentDocument } from '../interfaces';

/**
 * Service para buscar pagamentos
 */
export async function getPaymentService(id: string): Promise<OperationResult<IPaymentDocument>> {
  return getPayment(id);
}