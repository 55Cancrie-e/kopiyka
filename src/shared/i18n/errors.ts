import { ApiError } from '@contract/errors'
import { plural } from './plural'
import { useLanguage } from './useT'

// Ukrainian texts by error code. English shows the API's own message, which is already written
// for people; a code missing here falls back to it too.
const UK: Record<string, (details: Record<string, unknown>) => string> = {
  network_error: () => 'Немає зв’язку із сервером. Перевір інтернет і спробуй ще раз.',
  internal_error: () => 'Щось пішло не так на нашому боці. Спробуй трохи згодом.',
  database_not_configured: () => 'База даних ще не налаштована.',
  // The app repeats reads after a new session starts, so this reaches people only for writes.
  no_session: () => 'Сесія завершилась, тому це не збережено.',
  forbidden: () => 'Запити з інших сайтів заборонені.',
  not_found: () => 'Цього запису немає або його видалено.',
  validation_error: () => 'Дані не пройшли перевірку. Перевір їх і спробуй ще раз.',
  type_locked: () => 'У категорії є операції, тому її тип не змінити.',
  category_in_use: ({ count }) => {
    const n = typeof count === 'number' ? count : 0
    const operations = plural('uk', n, {
      one: 'операція',
      few: 'операції',
      many: 'операцій',
      other: 'операції',
    })
    return `У категорії ${n} ${operations}. Спершу перенеси або видали їх.`
  },
  duplicate_name: () => 'Категорія з такою назвою і такого типу вже є.',
  too_many_attempts: () => 'Забагато спроб. Спробуй ще раз за 15 хвилин.',
  invalid_credentials: () => 'Неправильна пошта або пароль.',
  email_taken: () => 'Акаунт із цією поштою вже існує.',
  not_member: () => 'Спершу створи акаунт.',
  already_member: () => 'Ти вже в акаунті.',
}

const SOMETHING_WENT_WRONG = {
  en: 'Something went wrong. Try again.',
  uk: 'Щось пішло не так. Спробуй ще раз.',
}

/**
 * Turns any error into a sentence for the screen, in the current language. `instead` gives a
 * screen's own text for a code whose general one does not fit there, in the current language.
 */
export function useErrorText(): (error: unknown, instead?: Record<string, string>) => string {
  const language = useLanguage()
  return (error, instead) => {
    if (error instanceof ApiError) {
      const own = instead?.[error.code]
      if (own) return own
      const text = language === 'uk' ? UK[error.code] : undefined
      return text ? text(error.details ?? {}) : error.message
    }
    if (language === 'en' && error instanceof Error) return error.message
    return SOMETHING_WENT_WRONG[language]
  }
}
