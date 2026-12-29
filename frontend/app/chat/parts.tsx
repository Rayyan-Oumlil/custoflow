import { useState } from "react"
import { TIMELINE, shortDate, timelineStep, type CustomerOrder } from "@/lib/chat"
import styles from "./chat.module.css"

const HEADLINES: Record<string, string> = {
  processing: "Being prepared",
  shipped: "Shipped",
  delivering: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
}

export function OrderCard({ order }: { order: CustomerOrder }) {
  const step = timelineStep(order.status)
  const items = order.items?.map((item) => item.name).join(", ")
  const eta = order.estimated_delivery && step !== null && step < 3 ? shortDate(order.estimated_delivery) : null
  return (
    <section className={styles.order} aria-label={`Order ${order.order_id}`}>
      <div className={styles.orderTop}>
        <span className={styles.eyebrow}>{eta ? "Arrives" : "Your order"}</span>
        <span className={styles.chip}>{HEADLINES[order.status] ?? order.status}</span>
      </div>
      <div className={styles.headline}>{eta ?? HEADLINES[order.status] ?? order.status}<span>.</span></div>
      <div>
        <strong>{items}</strong>
        <div className={styles.orderMeta}>
          Order {order.order_id}{order.total != null && ` · $${order.total.toFixed(2)}`}
        </div>
      </div>
      {step !== null && (
        <ol className={styles.timeline}>
          {TIMELINE.map((label, index) => (
            <li key={label} data-done={index <= step} aria-current={index === step ? "step" : undefined}>{label}</li>
          ))}
        </ol>
      )}
      {order.tracking_number && <div className={styles.orderMeta}>Tracking <code>{order.tracking_number}</code></div>}
    </section>
  )
}

export function Start({ onPick }: { onPick: (text: string) => void }) {
  const tiles = [
    { label: "Track my order", hint: "See where it is", text: "Where is my order?", tone: styles.tileIndigo },
    { label: "Start a return", hint: "Tell us what's wrong", text: "I'd like to start a return.", tone: styles.tileLime },
    { label: "Change address", hint: "Before it ships", text: "I need to change my delivery address.", tone: styles.tileWhite },
    { label: "Talk to a person", hint: "We'll pass it to the team", text: "I'd like to talk to a person.", tone: styles.tileInk },
  ]
  return (
    <div className={styles.start}>
      <h1>Hey,<br />what’s up?</h1>
      <div className={styles.tiles}>
        {tiles.map((tile) => (
          <button type="button" key={tile.label} className={`${styles.tile} ${tile.tone}`} onClick={() => onPick(tile.text)}>
            <strong>{tile.label}</strong>
            <small>{tile.hint}</small>
          </button>
        ))}
      </div>
    </div>
  )
}

export function Gate({ onSubmit }: { onSubmit: (id: string) => void }) {
  const [value, setValue] = useState("")
  const [error, setError] = useState("")
  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const id = value.trim()
    if (!/^cust[_-][0-9]{1,45}$/i.test(id)) return setError("Use the format cust_001.")
    onSubmit(id.toLowerCase())
  }
  return (
    <form className={styles.gate} onSubmit={submit} noValidate>
      <h1>Hi there.<br />Who’s this?</h1>
      <label htmlFor="customer-id">Customer ID</label>
      <input id="customer-id" className={styles.input} value={value} placeholder="cust_001" autoFocus
        aria-invalid={Boolean(error)} onChange={(event) => { setValue(event.target.value); setError("") }} />
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <button type="submit" className={styles.primary} disabled={!value.trim()}>Start chatting</button>
      <button type="button" className={styles.secondary} onClick={() => onSubmit("cust_001")}>Use the demo customer</button>
    </form>
  )
}
