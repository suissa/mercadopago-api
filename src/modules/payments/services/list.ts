import { listPayments } from '../repositories';
import type { OperationResult, PaginationOptions, SortOptions, ListFilterOptions } from '../types';
import type { IPaymentDocument } from '../interfaces';

/**
 * Service para listar pagamentos
 */
export async function listPaymentsService(
  filters?: ListFilterOptions, 
  pagination?: PaginationOptions, 
  sort?: SortOptions
): Promise<OperationResult<{ items: IPaymentDocument[]; total: number; page: number; limit: number }>> {
  
  const paginationDefaults: PaginationOptions = {
    page: 1,
    limit: 20,
    ...pagination
  };

  const sortDefaults: SortOptions = {
    field: 'createdAt',
    order: -1,
    ...sort
  };

  const result = await listPayments(filters || {});
  
  // Converter resultado para formato esperado pelo controller
  if (result.success && result.data) {
    return {
      success: true,
      data: {
        items: result.data.data || [],
        total: result.data.total || 0,
        page: paginationDefaults.page,
        limit: paginationDefaults.limit
      }
    };
  }
  
  return result as any;
}