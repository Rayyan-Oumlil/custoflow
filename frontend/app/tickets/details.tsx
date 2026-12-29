import { useLanguage } from "@/components/language"
import { ReturnActions } from "@/components/return-actions"
import type { CustomerOrder } from "@/lib/chat"
import { money, shortDate } from "@/lib/i18n"
import type { InboxTicket } from "@/lib/inbox"
import { customerName } from "@/lib/demo-customers"
import styles from "./inbox.module.css"

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className={styles.fact}><span>{label}</span><strong>{value}</strong></div>
}

interface DetailsProps {
  ticket: InboxTicket
  order: CustomerOrder | null
  summary: string | null
  otherRequests: number
  onReturnMoved: () => void
}

export function Details({ ticket, order, summary, otherRequests, onReturnMoved }: DetailsProps) {
  const { lang, t } = useLanguage()
  return (
    <>
      {summary && (
        <section className={styles.box}>
          <h2>{t.inbox.summary}</h2>
          <p>{summary}</p>
        </section>
      )}
      <section className={styles.box}>
        <h2>{t.inbox.request}</h2>
        <p>{ticket.issue}</p>
        <Fact label={t.inbox.priority} value={t.priority[ticket.priority] ?? ticket.priority} />
        <Fact label={t.inbox.status} value={t.status[ticket.status] ?? ticket.status} />
      </section>
      {order && (
        <section className={styles.box}>
          <h2>{t.inbox.order} {order.order_id}</h2>
          <Fact label={t.inbox.status} value={t.status[order.status] ?? order.status} />
          {order.items?.map((item) => (
            <Fact key={item.name} label={`${item.name}${item.quantity > 1 ? ` × ${item.quantity}` : ""}`}
              value={money(lang, item.price * item.quantity)} />
          ))}
          {order.total != null && <Fact label={t.inbox.total} value={money(lang, order.total)} />}
          {order.estimated_delivery && order.status !== "delivered" && <Fact label={t.inbox.arrives} value={shortDate(lang, order.estimated_delivery)} />}
          {order.tracking_number && <Fact label={t.inbox.tracking} value={order.tracking_number} />}
        </section>
      )}
      {order?.refund && (
        <section className={styles.box}>
          <h2>{t.returns.one}</h2>
          <Fact label={t.inbox.status} value={t.returns.status[order.refund.status]} />
          <Fact label={t.returns.amount} value={money(lang, order.refund.amount)} />
          <ReturnActions refund={order.refund} onMoved={onReturnMoved} />
        </section>
      )}
      <section className={styles.box}>
        <h2>{t.inbox.customer}</h2>
        <Fact label={t.inbox.name} value={customerName(ticket.customer_id, t.inbox.guest)} />
        <Fact label={t.inbox.other} value={otherRequests} />
      </section>
    </>
  )
}
