"use client"

import { useState } from "react"
import { useLanguage } from "./language"

/** Says that the data is private to this browser, and gives a fresh copy on request. */
export function DemoNote({ className }: { className?: string }) {
  const { t } = useLanguage()
  const [failed, setFailed] = useState(false)

  const reset = async () => {
    if (!window.confirm(t.demo.confirm)) return
    const response = await fetch("/reset", { method: "POST" }).catch(() => null)
    if (!response?.ok) return setFailed(true)
    localStorage.clear()
    window.location.assign(window.location.pathname)
  }

  return (
    <p className={className}>
      {failed ? t.demo.failed : t.demo.note}{" "}
      <button type="button" onClick={reset} style={{ textDecoration: "underline", fontWeight: 600, minHeight: 32 }}>{t.demo.reset}</button>
    </p>
  )
}
