import { defineMessages } from '@/shared/i18n'

/** Why a CSV file or row was not imported. The file format itself never changes with the language. */
export const csvMessages = defineMessages({
  en: {
    unclosedQuote: (line: number) => `Line ${line} has a quote that is never closed.`,
    empty: 'The file is empty.',
    missingColumns: (columns: string) => `Missing columns: ${columns}.`,
    badType: 'Type must be "income" or "expense".',
    badDate: (date: string) => `Date "${date}" should look like 2026-11-30.`,
    badAmount: (amount: string) => `Amount "${amount}" should be a positive number like 120.50.`,
    multiline: 'The note runs over several lines. Check this row for a stray quote.',
    longNote: (max: number) => `The note is longer than ${max} characters.`,
    noCategory: (type: 'income' | 'expense', name: string) =>
      `There is no ${type} category called "${name}".`,
  },
  uk: {
    unclosedQuote: (line) => `У рядку ${line} лапки відкрито, але не закрито.`,
    empty: 'Файл порожній.',
    missingColumns: (columns) => `Бракує стовпців: ${columns}.`,
    badType: 'Тип має бути "income" або "expense".',
    badDate: (date) => `Дата «${date}» має виглядати як 2026-11-30.`,
    badAmount: (amount) => `Сума «${amount}» має бути додатним числом, наприклад 120.50.`,
    multiline: 'Нотатка займає кілька рядків. Перевір, чи немає в цьому рядку зайвих лапок.',
    longNote: (max) => `Нотатка довша за ${max} символів.`,
    noCategory: (type, name) =>
      `Немає категорії ${type === 'income' ? 'доходів' : 'витрат'} з назвою «${name}».`,
  },
})

export type CsvTexts = (typeof csvMessages)['en']
