"use client"

import { useState } from "react"
import { apiClient } from "@/lib/api-client"
import type { Refund } from "@/lib/chat"
import { useLanguage } from "./language"
import styles from "./return-actions.module.css"

const NEXT: Partial<Record<Refund["status"], ("approved" | "rejected" | "processed")[]>> = {
  pending: ["approved", "rejected"],
  approved: ["processed"],
}

/** The buttons that move a return to its next step. Nothing once it is refunded or refused. */
export function ReturnActions({ refund, onMoved }: { refund: Refund; onMoved: () => void }) {
  const { t } = useLanguage()
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const steps = NEXT[refund.status]
  if (!steps) return null

  const move = async (status: string) => {
    setSaving(true)
    setFailed(false)
    try {
      await apiClient.put(`/refunds/${refund.refund_id}/status`, { status })
      onMoved()
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.actions}>
      {steps.map((step) => (
        <button type="button" key={step} data-main={step !== "rejected"} disabled={saving} onClick={() => move(step)}>
          {t.returns.actions[step]}
        </button>
      ))}
      {failed && <span role="alert">{t.inbox.saveError}</span>}
    </div>
  )
}
