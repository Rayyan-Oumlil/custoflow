"use client"

import { createContext, useContext } from "react"
import { useRouter } from "next/navigation"
import { LANG_COOKIE, MESSAGES, type Lang, type Messages } from "@/lib/i18n"

const LanguageContext = createContext<Lang>("en")

export function LanguageProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LanguageContext.Provider value={lang}>{children}</LanguageContext.Provider>
}

export function useLanguage(): { lang: Lang; t: Messages } {
  const lang = useContext(LanguageContext)
  return { lang, t: MESSAGES[lang] }
}

export function LanguageToggle({ className }: { className?: string }) {
  const { lang, t } = useLanguage()
  const router = useRouter()
  const other = lang === "en" ? "fr" : "en"
  const change = () => {
    document.cookie = `${LANG_COOKIE}=${other}; path=/; max-age=31536000; samesite=lax`
    router.refresh()
  }
  return (
    <button type="button" className={className} lang={other} title={t.otherLang} onClick={change}>
      {other.toUpperCase()}
    </button>
  )
}
