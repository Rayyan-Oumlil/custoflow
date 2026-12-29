"use client"

import { useEffect, useState } from "react"
import { useLanguage } from "@/components/language"
import { Returns } from "@/components/returns"
import { StaffHeader } from "@/components/staff-header"
import styles from "@/components/staff.module.css"
import { apiClient } from "@/lib/api-client"
import { customerName } from "@/lib/demo-customers"
import { money } from "@/lib/i18n"

interface Order {
  order_id: string
  customer_id: string
  status: string
  total: number
  items: { name: string; quantity: number }[]
}

export default function OrdersPage() {
  const { lang, t } = useLanguage()
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [filter, setFilter] = useState("all")
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    apiClient.get<{ orders: Order[] }>("/orders")
      .then((data) => setOrders(data.orders))
      .catch(() => setFailed(true))
  }, [])

  const statuses = ["all", ...new Set(orders?.map((order) => order.status))]
  const shown = orders?.filter((order) => filter === "all" || order.status === filter) ?? []

  return (
    <div className={styles.page}>
      <StaffHeader />
      <main className={styles.main}>
        <div>
          <h1>{t.orders.title}</h1>
          <p className={styles.muted}>{t.orders.intro}</p>
        </div>
        <Returns />
        {failed && <div className={styles.banner} role="alert">{t.orders.error}</div>}
        {!failed && !orders && <p className={styles.muted} role="status">{t.orders.loading}</p>}
        {orders && (
          <>
            <div className={styles.filters}>
              {statuses.map((status) => (
                <button type="button" key={status} aria-pressed={filter === status} onClick={() => setFilter(status)}>
                  {status === "all" ? t.orders.all : t.status[status] ?? status}
                </button>
              ))}
            </div>
            <div className={styles.box}>
              <ul className={styles.orders}>
                {shown.map((order) => (
                  <li key={order.order_id}>
                    <strong>#{order.order_id}</strong>
                    <span>{customerName(order.customer_id, t.inbox.guest)}</span>
                    <span className={styles.muted}>
                      {order.items.map((item) => (item.quantity > 1 ? `${item.quantity} × ${item.name}` : item.name)).join(", ")}
                    </span>
                    <span>{money(lang, order.total)}</span>
                    <span className={styles.badge} data-tone={order.status}>{t.status[order.status] ?? order.status}</span>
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
