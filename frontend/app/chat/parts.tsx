import { useEffect, useState } from "react"
import { DemoNote } from "@/components/demo-note"
import { useLanguage } from "@/components/language"
import { timelineStep, type CustomerOrder } from "@/lib/chat"
import { DEMO_CUSTOMERS } from "@/lib/demo-customers"
import { money, shortDate } from "@/lib/i18n"
import styles from "./chat.module.css"

export function OrderCard({ order }: { order: CustomerOrder }) {
  const { lang, t } = useLanguage()
  const step = timelineStep(order.status)
  const status = t.status[order.status] ?? order.status
  const items = order.items?.map((item) => item.name).join(", ")
  // The dot is the design's own: French short months ("janv.") already end with one
  const eta = order.estimated_delivery && step !== null && step < 3 ? shortDate(lang, order.estimated_delivery) : null
  return (
    <section className={styles.order} aria-label={`${t.chat.order} ${order.order_id}`}>
      <div className={styles.orderTop}>
        <span className={styles.eyebrow}>{eta ? t.chat.arrives : t.chat.yourOrder}</span>
        <span className={styles.chip}>{status}</span>
      </div>
      <div className={styles.headline}>{(eta ?? status).replace(/\.$/, "")}<span>.</span></div>
      <div>
        <strong>{items}</strong>
        <div className={styles.orderMeta}>
          {t.chat.order} {order.order_id}{order.total != null && ` · ${money(lang, order.total)}`}
        </div>
      </div>
      {step !== null && (
        <ol className={styles.timeline}>
          {t.chat.timeline.map((label, index) => (
            <li key={label} data-done={index <= step} aria-current={index === step ? "step" : undefined}>{label}</li>
          ))}
        </ol>
      )}
      {order.tracking_number && <div className={styles.orderMeta}>{t.chat.tracking} <code>{order.tracking_number}</code></div>}
    </section>
  )
}

/** Answers take 10 to 40 seconds: say what is happening instead of repeating one line. */
export function Working({ orderId }: { orderId: string | null }) {
  const { t } = useLanguage()
  const [stage, setStage] = useState(0)
  useEffect(() => {
    const timers = [6000, 18000].map((delay, index) => setTimeout(() => setStage(index + 1), delay))
    return () => timers.forEach(clearTimeout)
  }, [])
  return (
    <div className={styles.working} role="status">
      {stage === 0 && orderId ? `${t.chat.checking} ${orderId}…` : t.chat.working[stage]}
    </div>
  )
}

const TONES = [styles.tileBrand, styles.tileLime, styles.tileWhite, styles.tileInk]

export function Start({ onPick }: { onPick: (text: string) => void }) {
  const { t } = useLanguage()
  return (
    <div className={styles.start}>
      <h1>{t.chat.startA}<br />{t.chat.startB}</h1>
      <div className={styles.tiles}>
        {t.chat.tiles.map((tile, index) => (
          <button type="button" key={tile.label} className={`${styles.tile} ${TONES[index]}`} onClick={() => onPick(tile.text)}>
            <strong>{tile.label}</strong>
            <small>{tile.hint}</small>
          </button>
        ))}
      </div>
    </div>
  )
}

export function Gate({ onSubmit }: { onSubmit: (id: string) => void }) {
  const { t } = useLanguage()
  return (
    <main className={styles.gate}>
      <h1>{t.chat.gateA}<br />{t.chat.gateB}</h1>
      <p>{t.chat.gateText}</p>
      <ul className={styles.people}>
        {Object.entries(DEMO_CUSTOMERS).map(([id, name]) => (
          <li key={id}>
            <button type="button" className={styles.secondary} onClick={() => onSubmit(id)}>{name}</button>
          </li>
        ))}
      </ul>
      <DemoNote className={styles.demoNote} />
    </main>
  )
}
