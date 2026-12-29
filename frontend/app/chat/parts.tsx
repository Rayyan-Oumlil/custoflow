import { useEffect, useState } from "react"
import { DemoNote } from "@/components/demo-note"
import { useLanguage } from "@/components/language"
import { apiClient } from "@/lib/api-client"
import { refundStep, timelineStep, type CustomerOrder, type Refund } from "@/lib/chat"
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
      {order.refund && <ReturnTracker refund={order.refund} />}
    </section>
  )
}

function ReturnTracker({ refund }: { refund: Refund }) {
  const { lang, t } = useLanguage()
  const step = refundStep(refund.status)
  return (
    <div className={styles.refund} role="status">
      <div className={styles.orderTop}>
        <strong>{t.returns.yours} · {money(lang, refund.amount)}</strong>
        <span className={styles.chip}>{t.returns.status[refund.status]}</span>
      </div>
      {step === null ? <div className={styles.orderMeta}>{t.returns.refusedHint}</div> : (
        <ol className={styles.timeline}>
          {t.returns.timeline.map((label, index) => (
            <li key={label} data-done={index <= step} aria-current={index === step ? "step" : undefined}>{label}</li>
          ))}
        </ol>
      )}
    </div>
  )
}

const RATED_KEY = "custoflow_rated"
const readRated = (): Record<string, boolean> => JSON.parse(localStorage.getItem(RATED_KEY) ?? "{}")

/** One quick question per conversation. "No" offers a person. */
export function Rate({ sessionId, onPerson }: { sessionId: string; onPerson: () => void }) {
  const { t } = useLanguage()
  const [helped, setHelped] = useState<boolean | null>(() => readRated()[sessionId] ?? null)
  const [failed, setFailed] = useState(false)

  const rate = async (value: boolean) => {
    setFailed(false)
    try {
      await apiClient.post("/ratings", { session_id: sessionId, helped: value })
      localStorage.setItem(RATED_KEY, JSON.stringify({ ...readRated(), [sessionId]: value }))
      setHelped(value)
    } catch {
      setFailed(true)
    }
  }

  if (helped !== null) {
    return (
      <div className={styles.rate} role="status">
        {helped ? t.chat.rate.thanks : t.chat.rate.sorry}
        {!helped && <button type="button" className={styles.secondary} onClick={onPerson}>{t.chat.rate.person}</button>}
      </div>
    )
  }
  return (
    <div className={styles.rate}>
      {failed ? t.chat.rate.failed : t.chat.rate.ask}
      <button type="button" className={styles.secondary} onClick={() => rate(true)}>{t.chat.rate.yes}</button>
      <button type="button" className={styles.secondary} onClick={() => rate(false)}>{t.chat.rate.no}</button>
    </div>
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
