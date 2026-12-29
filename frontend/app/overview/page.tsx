"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { DemoNote } from "@/components/demo-note"
import { useLanguage } from "@/components/language"
import { StaffHeader } from "@/components/staff-header"
import styles from "@/components/staff.module.css"
import { apiClient } from "@/lib/api-client"
import { customerName } from "@/lib/demo-customers"
import { weekday } from "@/lib/i18n"
import { countBy, queueFor, type InboxTicket } from "@/lib/inbox"

interface Totals {
  total_messages: number
  active_sessions: number
  open_tickets: number
  resolved_tickets: number
  avg_response_time: number
}

interface Day { interactions: number }
interface Order { status: string }
interface Insights { topics: { topic: string; chats: number; to_person: number }[]; ratings: number; helped: number }

function Breakdown({ title, counts, labels }: { title: string; counts: [string, number][]; labels: Record<string, string> }) {
  const peak = Math.max(1, ...counts.map(([, count]) => count))
  return (
    <section className={styles.box}>
      <h2>{title}</h2>
      <ul className={styles.bars}>
        {counts.map(([key, count]) => (
          <li key={key} data-tone={key}>
            <span>{labels[key] ?? key}</span>
            <span className={styles.track}><i style={{ display: "block", width: `${(count / peak) * 100}%` }} /></span>
            <span>{count}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function DashboardPage() {
  const { lang, t } = useLanguage()
  const [totals, setTotals] = useState<Totals | null>(null)
  const [days, setDays] = useState<Day[]>([])
  const [tickets, setTickets] = useState<InboxTicket[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [insights, setInsights] = useState<Insights | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    Promise.all([
      apiClient.get<Totals>("/analytics"),
      apiClient.get<Day[]>("/analytics/daily"),
      apiClient.get<{ tickets: InboxTicket[] }>("/tickets"),
      apiClient.get<{ orders: Order[] }>("/orders"),
      apiClient.get<Insights>("/analytics/insights"),
    ])
      .then(([nextTotals, nextDays, data, nextOrders, nextInsights]) => {
        setInsights(nextInsights)
        setTotals(nextTotals)
        setDays(nextDays)
        setTickets(data.tickets)
        setOrders(nextOrders.orders)
      })
      .catch(() => setFailed(true))
  }, [])

  const stats = totals ? [
    { label: t.dashboard.messages, tone: "brand", value: totals.total_messages },
    { label: t.dashboard.open, tone: "lime", value: totals.open_tickets },
    { label: t.dashboard.resolved, tone: "plain", value: totals.resolved_tickets },
    { label: t.dashboard.replyTime, tone: "ink", value: `${totals.avg_response_time.toLocaleString(lang, { maximumFractionDigits: 1 })} s` },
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
          <h1>{t.dashboard.title}</h1>
          <p className={styles.muted}>{t.dashboard.intro}</p>
          <DemoNote className={styles.muted} />
        </div>
        {failed && <div className={styles.banner} role="alert">{t.dashboard.error}</div>}
        {!failed && !totals && <p className={styles.muted} role="status">{t.dashboard.loading}</p>}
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
              <h2>{t.dashboard.perDay}</h2>
              <ol className={styles.chart}>
                {days.map((day, index) => (
                  <li key={index}>
                    <span>{day.interactions}</span>
                    <i style={{ height: `${(day.interactions / peak) * 100}px` }} />
                    <span className={styles.muted}>{weekday(lang, days.length - 1 - index)}</span>
                  </li>
                ))}
              </ol>
            </section>
            {insights && (
              <section className={styles.box}>
                <h2>{t.dashboard.topicsTitle}</h2>
                <ul className={styles.topics}>
                  {insights.topics.map((row) => (
                    <li key={row.topic}>
                      <strong>{t.dashboard.topics[row.topic] ?? row.topic}</strong>
                      <span className={styles.muted}>{t.dashboard.chats(row.chats, row.to_person)}</span>
                      <span className={styles.track}><i style={{ width: `${(row.chats / insights.topics[0].chats) * 100}%` }} /></span>
                    </li>
                  ))}
                </ul>
                {insights.ratings > 0 && <p><strong>{t.dashboard.helped(insights.helped, insights.ratings)}</strong></p>}
              </section>
            )}
            <div className={styles.columns}>
              <Breakdown title={t.dashboard.byStatus} counts={byStatus} labels={t.status} />
              <Breakdown title={t.dashboard.byPriority} counts={byPriority} labels={t.priority} />
            </div>
            <section className={styles.box}>
              <h2>{t.dashboard.waiting}</h2>
              {waiting.length === 0 && <p className={styles.muted}>{t.dashboard.nothing}</p>}
              {waiting.map((ticket) => (
                <Link key={ticket.ticket_id} href={`/tickets?request=${ticket.ticket_id}`} className={styles.row}>
                  <strong>{customerName(ticket.customer_id, t.inbox.guest)}</strong>
                  <span className={styles.badge} data-tone={ticket.priority}>{t.priority[ticket.priority] ?? ticket.priority}</span>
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
