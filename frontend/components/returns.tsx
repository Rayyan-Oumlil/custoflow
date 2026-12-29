"use client"

import { useCallback, useEffect, useState } from "react"
import { apiClient } from "@/lib/api-client"
import type { Refund } from "@/lib/chat"
import { customerName } from "@/lib/demo-customers"
import { money, shortDate } from "@/lib/i18n"
import { useLanguage } from "./language"
import { ReturnActions } from "./return-actions"
import styles from "./staff.module.css"

/** Every return customers asked for, with the next step for staff. */
export function Returns() {
  const { lang, t } = useLanguage()
  const [refunds, setRefunds] = useState<Refund[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    apiClient.get<Refund[]>("/refunds")
      .then((list) => { setRefunds(list); setFailed(false) })
      .catch(() => setFailed(true))
  }, [])
  useEffect(load, [load])

  if (failed) return <div className={styles.banner} role="alert">{t.returns.error}</div>
  if (!refunds) return null
  return (
    <section className={styles.box} aria-label={t.returns.title}>
      <h2>{t.returns.title}</h2>
      {refunds.length === 0 && <p className={styles.muted}>{t.returns.none}</p>}
      <ul className={styles.returns}>
        {refunds.map((refund) => (
          <li key={refund.refund_id}>
            <div>
              <strong>{customerName(refund.customer_id, t.inbox.guest)} · {money(lang, refund.amount)}</strong>
              <span className={styles.badge} data-tone={refund.status}>{t.returns.status[refund.status]}</span>
            </div>
            <span className={styles.muted}>
              #{refund.order_id} · {shortDate(lang, refund.created_at)}{refund.reason && ` · ${refund.reason}`}
            </span>
            <ReturnActions refund={refund} onMoved={load} />
          </li>
        ))}
      </ul>
    </section>
  )
}
