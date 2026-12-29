"use client"

import { useEffect, useState } from "react"
import { StaffHeader } from "@/components/staff-header"
import styles from "@/components/staff.module.css"
import { apiClient } from "@/lib/api-client"
import { DEMO_CUSTOMERS } from "@/lib/demo-customers"
import { namesFromSessions } from "@/lib/inbox"

interface Order {
  order_id: string
  customer_id: string
  status: string
  total: number
  items: { name: string; quantity: number }[]
}

const label = (status: string) => status.replace(/_/g, " ")

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [names, setNames] = useState(DEMO_CUSTOMERS)
  const [filter, setFilter] = useState("all")
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    apiClient.get<{ orders: Order[] }>("/orders")
      .then((data) => setOrders(data.orders))
      .catch(() => setFailed(true))
    apiClient.get<{ customer_id?: string; name?: string }[]>("/sessions/all/active")
      .then((sessions) => setNames({ ...DEMO_CUSTOMERS, ...namesFromSessions(sessions) }))
      .catch(() => {})
  }, [])

  const statuses = ["all", ...new Set(orders?.map((order) => order.status))]
  const shown = orders?.filter((order) => filter === "all" || order.status === filter) ?? []

  return (
    <div className={styles.page}>
      <StaffHeader />
      <main className={styles.main}>
        <div>
          <h1>Orders</h1>
          <p className={styles.muted}>The orders the assistant can look up in the chat.</p>
        </div>
        {failed && <div className={styles.banner} role="alert">We couldn&apos;t load the orders. Refresh to try again.</div>}
        {!failed && !orders && <p className={styles.muted} role="status">Loading…</p>}
        {orders && (
          <>
            <div className={styles.filters}>
              {statuses.map((status) => (
                <button type="button" key={status} aria-pressed={filter === status} onClick={() => setFilter(status)}>
                  {label(status)}
                </button>
              ))}
            </div>
            <div className={styles.box}>
              <ul className={styles.orders}>
                {shown.map((order) => (
                  <li key={order.order_id}>
                    <strong>#{order.order_id}</strong>
                    <span>{names[order.customer_id] ?? order.customer_id}</span>
                    <span className={styles.muted}>
                      {order.items.map((item) => (item.quantity > 1 ? `${item.quantity} × ${item.name}` : item.name)).join(", ")}
                    </span>
                    <span>${order.total.toFixed(2)}</span>
                    <span className={styles.badge} data-tone={order.status}>{label(order.status)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
