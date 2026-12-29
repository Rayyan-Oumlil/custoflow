"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { StaffHeader } from "@/components/staff-header"
import styles from "@/components/staff.module.css"
import { apiClient } from "@/lib/api-client"
import { customerName } from "@/lib/demo-customers"
import { countBy, queueFor, type InboxTicket } from "@/lib/inbox"

interface Totals {
  total_messages: number
  active_sessions: number
  open_tickets: number
  resolved_tickets: number
  avg_response_time: number
}

interface Day { day: string; interactions: number }
interface Order { status: string }

function Breakdown({ title, counts }: { title: string; counts: [string, number][] }) {
  const peak = Math.max(1, ...counts.map(([, count]) => count))
  return (
    <section className={styles.box}>
      <h2>{title}</h2>
      <ul className={styles.bars}>
        {counts.map(([key, count]) => (
          <li key={key} data-tone={key}>
            <span>{key.replace(/_/g, " ")}</span>
            <span className={styles.track}><i style={{ display: "block", width: `${(count / peak) * 100}%` }} /></span>
            <span>{count}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function DashboardPage() {
  const [totals, setTotals] = useState<Totals | null>(null)
  const [days, setDays] = useState<Day[]>([])
  const [tickets, setTickets] = useState<InboxTicket[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    Promise.all([
      apiClient.get<Totals>("/analytics"),
      apiClient.get<Day[]>("/analytics/daily"),
      apiClient.get<{ tickets: InboxTicket[] }>("/tickets"),
      apiClient.get<{ orders: Order[] }>("/orders"),
    ])
      .then(([nextTotals, nextDays, data, nextOrders]) => {
        setTotals(nextTotals)
        setDays(nextDays)
        setTickets(data.tickets)
        setOrders(nextOrders.orders)
      })
      .catch(() => setFailed(true))
  }, [])

  const stats = totals ? [
    { label: "Messages handled", tone: "indigo", value: totals.total_messages },
    { label: "Open requests", tone: "lime", value: totals.open_tickets },
    { label: "Resolved requests", tone: "plain", value: totals.resolved_tickets },
    { label: "Average reply time", tone: "ink", value: `${totals.avg_response_time.toFixed(1)} s` },
  ] : []
  const peak = Math.max(1, ...days.map((day) => day.interactions))
  const open = queueFor(tickets, "open")
  const waiting = open.slice(0, 4)
  const byPriority = countBy(open.map((ticket) => ticket.priority))
  const byStatus = countBy(orders.map((order) => order.status))

  return (
    <div className={styles.page}>
      <StaffHeader />
      <main className={styles.main}>
        <div>
          <h1>Dashboard</h1>
          <p className={styles.muted}>How support is doing right now, using made-up customers and orders.</p>
        </div>
        {failed && <div className={styles.banner} role="alert">We couldn&apos;t load the numbers. Refresh to try again.</div>}
        {!failed && !totals && <p className={styles.muted} role="status">Loading…</p>}
        {totals && (
          <>
            <div className={styles.stats}>
              {stats.map((stat) => (
                <div key={stat.label} className={`${styles.box} ${styles.stat}`} data-tone={stat.tone}>
                  <span>{stat.label}</span>
                  <strong>{stat.value}</strong>
                </div>
              ))}
            </div>
            <section className={styles.box}>
              <h2>Messages per day, last 7 days</h2>
              <ol className={styles.chart}>
                {days.map((day, index) => (
                  <li key={index}>
                    <span>{day.interactions}</span>
                    <i style={{ height: `${(day.interactions / peak) * 100}px` }} />
                    <span className={styles.muted}>{day.day}</span>
                  </li>
                ))}
              </ol>
            </section>
            <div className={styles.columns}>
              <Breakdown title="Orders by status" counts={byStatus} />
              <Breakdown title="Open requests by priority" counts={byPriority} />
            </div>
            <section className={styles.box}>
              <h2>Waiting for a person</h2>
              {waiting.length === 0 && <p className={styles.muted}>Nothing waiting.</p>}
              {waiting.map((ticket) => (
                <Link key={ticket.ticket_id} href="/tickets" className={styles.row}>
                  <strong>{customerName(ticket.customer_id)}</strong>
                  <span className={styles.badge} data-tone={ticket.priority}>{ticket.priority}</span>
                  <span className={styles.muted}>{ticket.issue}</span>
                </Link>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  )
}
