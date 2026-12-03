import type { TransactionType } from '@contract/domain'
import { defineMessages } from '@/shared/i18n'

const ofType = (type: TransactionType) => (type === 'income' ? 'доходів' : 'витрат')

export const messages = defineMessages({
  en: {
    title: 'Budgets',
    subtitle: (month: string) => `Spending limits for ${month}.`,
    addCategory: 'Add category',
    editCategory: 'Edit category',
    expenses: 'Expenses',
    income: 'Income',
    edit: (name: string) => `Edit ${name}`,
    of: 'of',
    spentNoLimit: ' spent, no limit',
    budgetUsed: (name: string) => `${name} budget used`,
    left: 'left',
    over: 'over',
    name: 'Name',
    usedFor: 'Used for',
    typeLocked: (type: TransactionType) => `This category has transactions, so it stays ${type}.`,
    colour: 'Colour',
    monthlyLimit: 'Monthly limit',
    limitHint: "Leave empty if you don't want a limit.",
    noLimit: 'No limit',
    deleteCategory: 'Delete category',
    cancel: 'Cancel',
    saving: 'Saving…',
    saveChanges: 'Save changes',
    validation: {
      nameMissing: 'Give the category a name.',
      nameTooLong: 'Keep it under 30 characters.',
      colourMissing: 'Pick a colour.',
      nameTaken: (type: TransactionType) => `You already have an ${type} category with this name.`,
      budgetInvalid: 'Enter a positive amount or leave it empty.',
    },
  },
  uk: {
    title: 'Бюджети',
    // No full stop: the Ukrainian month already ends with «р.».
    subtitle: (month) => `Бюджети витрат на ${month}`,
    addCategory: 'Додати категорію',
    editCategory: 'Редагувати категорію',
    expenses: 'Витрати',
    income: 'Доходи',
    edit: (name) => `Редагувати: ${name}`,
    of: 'з',
    spentNoLimit: ' без бюджету',
    budgetUsed: (name) => `Використання бюджету: ${name}`,
    left: 'залишилось',
    over: 'понад бюджет',
    name: 'Назва',
    usedFor: 'Для чого',
    typeLocked: (type) => `У категорії є операції, тому вона лишається категорією ${ofType(type)}.`,
    colour: 'Колір',
    monthlyLimit: 'Бюджет на місяць',
    limitHint: 'Залиш порожнім, якщо бюджет не потрібен.',
    noLimit: 'Без бюджету',
    deleteCategory: 'Видалити категорію',
    cancel: 'Скасувати',
    saving: 'Збереження…',
    saveChanges: 'Зберегти зміни',
    validation: {
      nameMissing: 'Дай категорії назву.',
      nameTooLong: 'Назва має бути коротша за 30 символів.',
      colourMissing: 'Вибери колір.',
      nameTaken: (type) => `Категорія ${ofType(type)} з такою назвою вже є.`,
      budgetInvalid: 'Введи додатну суму або залиш поле порожнім.',
    },
  },
})

/** The category form's validation texts in one language. */
export type CategoryValidationTexts = (typeof messages)['en']['validation']
