"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { StaffHeader } from "@/components/staff-header"
import styles from "@/components/staff.module.css"
import { apiClient } from "@/lib/api-client"
import { queueFor, type InboxTicket } from "@/lib/inbox"

interface Totals {
  total_messages: number
  active_sessions: number
  open_tickets: number
  resolved_tickets: number
  avg_response_time: number
}

interface Day { day: string; interactions: number }

export default function DashboardPage() {
  const [totals, setTotals] = useState<Totals | null>(null)
  const [days, setDays] = useState<Day[]>([])
  const [tickets, setTickets] = useState<InboxTicket[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    Promise.all([
      apiClient.get<Totals>("/analytics"),
      apiClient.get<Day[]>("/analytics/daily"),
      apiClient.get<{ tickets: InboxTicket[] }>("/tickets"),
    ])
      .then(([nextTotals, nextDays, data]) => {
        setTotals(nextTotals)
        setDays(nextDays)
        setTickets(data.tickets)
      })
      .catch(() => setFailed(true))
  }, [])

  const stats = totals ? [
    { label: "Messages handled", value: totals.total_messages },
    { label: "Open requests", value: totals.open_tickets },
    { label: "Resolved requests", value: totals.resolved_tickets },
    { label: "Average reply time", value: `${totals.avg_response_time.toFixed(1)} s` },
  ] : []
  const peak = Math.max(1, ...days.map((day) => day.interactions))
  const waiting = queueFor(tickets, "open").slice(0, 4)

  return (
    <div className={styles.page}>
      <StaffHeader />
      <main className={styles.main}>
        <div>
          <h1>Dashboard</h1>
          <p className={styles.muted}>How the assistant is doing, from the demo data.</p>
        </div>
        {failed && <div className={styles.banner} role="alert">We couldn&apos;t load the numbers. Refresh to try again.</div>}
        {!failed && !totals && <p className={styles.muted} role="status">Loading…</p>}
        {totals && (
          <>
            <div className={styles.stats}>
              {stats.map((stat) => (
                <div key={stat.label} className={`${styles.box} ${styles.stat}`}>
                  <span className={styles.muted}>{stat.label}</span>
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
            <section className={styles.box}>
              <h2>Waiting for a person</h2>
              {waiting.length === 0 && <p className={styles.muted}>Nothing waiting.</p>}
              {waiting.map((ticket) => (
                <Link key={ticket.ticket_id} href="/tickets" className={styles.row}>
                  <span>{ticket.issue}</span>
                  <span className={styles.badge} data-tone={ticket.priority}>{ticket.priority}</span>
                </Link>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  )
}
