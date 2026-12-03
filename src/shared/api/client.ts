import { getLanguage } from '@/shared/i18n/language'
import { z } from 'zod'
import {
  importResultSchema,
  MAX_EXPORT,
  monthSummarySchema,
  monthTotalsSchema,
  sessionSchema,
  transactionPageSchema,
} from '@contract/api'
import type {
  ChangePasswordInput,
  DeleteAccountInput,
  SignInInput,
  SignUpInput,
} from '@contract/auth'
import { todayIso } from '@contract/dates'
import {
  type CategoryInput,
  categorySchema,
  categoryWithUsageSchema,
  type TransactionInput,
  transactionSchema,
} from '@contract/domain'
import { DEFAULT_FILTERS, filtersToParams, type TransactionFilters } from '@contract/filters'
import { request, startSession } from './http'

/** What the API answers with 204 No Content. */
const noContent = z.undefined()

/**
 * The only way the app reaches its data: typed calls to the API under `/api`. Entity hooks and
 * pages use these methods and never build URLs or parse responses themselves.
 */
export const apiClient = {
  session: {
    /** Starts a guest workspace, or resumes the one this browser already has. */
    ensure: startSession,
  },
  auth: {
    /** Turns this browser's guest into an account; its data stays. */
    signUp: (input: SignUpInput) =>
      request('POST', '/auth/sign-up', sessionSchema, { body: input }),
    /** Opens an account in this browser. A guest the browser held is deleted. */
    signIn: (input: SignInInput) =>
      request('POST', '/auth/sign-in', sessionSchema, { body: input }),
    /** Ends this browser's session. Writes must be JSON, hence the empty body. */
    signOut: () => request('POST', '/auth/sign-out', noContent, { body: {} }),
  },
  account: {
    /** Replaces the password and signs out the account's other browsers. */
    changePassword: (input: ChangePasswordInput) =>
      request('PUT', '/account/password', noContent, { body: input }),
    /** Deletes the account and all its data. */
    delete: (input: DeleteAccountInput) =>
      request('DELETE', '/account', noContent, { body: input }),
  },
  transactions: {
    /** One page of transactions matching the filters, with totals over all matches. */
    list: (filters: TransactionFilters = DEFAULT_FILTERS) =>
      request('GET', '/transactions', transactionPageSchema, {
        query: filtersToParams(filters),
      }),
    /** Every transaction matching the filters, up to 10,000, for CSV export. */
    export: async (filters: TransactionFilters = DEFAULT_FILTERS) => {
      const rows = await request('GET', '/transactions/export', z.array(transactionSchema), {
        query: filtersToParams({ ...filters, page: 1 }),
      })
      // The API adds one row past the limit when more match.
      return { transactions: rows.slice(0, MAX_EXPORT), truncated: rows.length > MAX_EXPORT }
    },
    create: (input: TransactionInput) =>
      request('POST', '/transactions', transactionSchema, { body: input }),
    update: (id: string, input: TransactionInput) =>
      request('PUT', `/transactions/${encodeURIComponent(id)}`, transactionSchema, {
        body: input,
      }),
    remove: (id: string) => request('DELETE', `/transactions/${encodeURIComponent(id)}`, noContent),
    /** Adds many transactions at once; all of them or none. */
    importMany: (inputs: TransactionInput[]) =>
      request('POST', '/transactions/import', importResultSchema, { body: inputs }),
  },
  categories: {
    list: () => request('GET', '/categories', z.array(categoryWithUsageSchema)),
    create: (input: CategoryInput) =>
      request('POST', '/categories', categorySchema, { body: input }),
    update: (id: string, input: CategoryInput) =>
      request('PUT', `/categories/${encodeURIComponent(id)}`, categorySchema, { body: input }),
    remove: (id: string) => request('DELETE', `/categories/${encodeURIComponent(id)}`, noContent),
  },
  stats: {
    month: (month: string) =>
      request('GET', '/stats/month', monthSummarySchema, { query: { month } }),
    trend: (end: string, count = 6) =>
      request('GET', '/stats/trend', z.array(monthTotalsSchema), {
        query: { end, count: String(count) },
      }),
  },
  data: {
    /** Replaces all data with fresh demo data, or with the default categories and nothing else. */
    reset: ({ withDemo }: { withDemo: boolean }) =>
      request('POST', '/data/reset', noContent, {
        body: { withDemo, today: todayIso(), language: getLanguage() },
      }),
  },
}
