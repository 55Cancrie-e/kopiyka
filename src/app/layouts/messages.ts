import { defineMessages } from '@/shared/i18n'

export const messages = defineMessages({
  en: {
    memberFooter: 'Your data is private to your account.',
    guestFooter: "Demo data on a shared server. It's deleted after 14 days without a visit.",
    guestFooterLink: 'Create an account',
    guestFooterEnd: ' to keep it.',
  },
  uk: {
    memberFooter: 'Твої дані доступні лише у твоєму акаунті.',
    guestFooter: 'Демо-дані на спільному сервері. Їх видаляють через 14 днів без відвідин.',
    guestFooterLink: 'Створи акаунт',
    guestFooterEnd: ', щоб їх зберегти.',
  },
})
