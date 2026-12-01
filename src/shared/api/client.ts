import { categoriesApi } from '@/server/categories'
import { resetData } from '@/server/db'
import { transactionsApi } from '@/server/transactions'

/**
 * The only way the app reaches its data.
 *
 * Today every call goes to the fake backend in `src/server`, which keeps data in localStorage.
 * When a real API arrives, only the inside of this object changes to HTTP requests; entity
 * hooks and pages keep calling the same methods.
 */
export const apiClient = {
  transactions: transactionsApi,
  categories: categoriesApi,
  data: {
    /** Replaces all data with fresh demo data, or with the default categories and nothing else. */
    reset: resetData,
  },
}
