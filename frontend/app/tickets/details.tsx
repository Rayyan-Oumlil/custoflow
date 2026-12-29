import type { CustomerOrder } from "@/lib/chat"
import { isDone, type InboxTicket } from "@/lib/inbox"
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
}

export function Details({ ticket, order, summary, otherRequests }: DetailsProps) {
  return (
    <>
      {summary && (
        <section className={styles.box}>
          <h2>Summary</h2>
          <p>{summary}</p>
        </section>
      )}
      <section className={styles.box}>
        <h2>Request</h2>
        <p>{ticket.issue}</p>
        <Fact label="Priority" value={ticket.priority} />
        <Fact label="Status" value={isDone(ticket.status) ? "Resolved" : ticket.status.replace("_", " ")} />
      </section>
      {order && (
        <section className={styles.box}>
          <h2>Order {order.order_id}</h2>
          <Fact label="Status" value={order.status.replace("_", " ")} />
          {order.items?.map((item) => (
            <Fact key={item.name} label={`${item.name}${item.quantity > 1 ? ` × ${item.quantity}` : ""}`}
              value={`$${(item.price * item.quantity).toFixed(2)}`} />
          ))}
          {order.total != null && <Fact label="Total" value={`$${order.total.toFixed(2)}`} />}
          {order.tracking_number && <Fact label="Tracking" value={order.tracking_number} />}
        </section>
      )}
      <section className={styles.box}>
        <h2>Customer</h2>
        <Fact label="Name" value={customerName(ticket.customer_id)} />
        <Fact label="Other requests" value={otherRequests} />
      </section>
    </>
  )
}
