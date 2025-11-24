import { updatePayment, patchPayment } from '../repositories';
import type { OperationResult, UpdateOptions } from '../types';
import type { IPaymentDocument } from '../interfaces';

/**
 * Service para atualizar pagamentos
 */
export async function updatePaymentService(
  id: string, 
  data: Partial<IPaymentDocument>, 
  options?: UpdateOptions
): Promise<OperationResult<IPaymentDocument>> {
  
  // Se método é patch, usar patchPayment, senão usar updatePayment
  if (options?.method === 'patch') {
    return patchPayment(id, data as Record<string, any>, options);
  }
  
  return updatePayment(id, data, options);
}