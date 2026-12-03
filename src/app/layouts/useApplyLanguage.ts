import { useEffect } from 'react'
import { useLanguage } from '@/shared/i18n'

/** Keeps `<html lang>` and the tab title in step with the chosen language. */
export function useApplyLanguage() {
  const language = useLanguage()

  useEffect(() => {
    document.documentElement.lang = language
    document.title = language === 'uk' ? 'Копійка' : 'Kopiyka'
  }, [language])
}
