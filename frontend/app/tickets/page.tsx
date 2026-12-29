"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { age, isDone, queueFor, type InboxTicket, type QueueTab } from "@/lib/inbox"
import { Details } from "./details"
import { useInbox } from "./use-inbox"
import styles from "./inbox.module.css"

const NAV = [
  { label: "Inbox", href: "/tickets" },
  { label: "Overview", href: "/overview" },
  { label: "Orders", href: "/orders" },
  { label: "Monitoring", href: "/monitoring" },
  { label: "Analytics", href: "/analytics" },
  { label: "Learning", href: "/agent-refinements" },
  { label: "Customer chat", href: "/chat" },
]

export default function InboxPage() {
  const inbox = useInbox()
  const [tab, setTab] = useState<QueueTab>("open")
  const [reply, setReply] = useState("")
  const [showDetails, setShowDetails] = useState(false)
  const log = useRef<HTMLDivElement>(null)
  const { tickets, selected } = inbox

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [inbox.messages?.length, selected?.ticket_id])

  const name = (ticket: InboxTicket) => inbox.names[ticket.customer_id ?? ""] ?? ticket.customer_id ?? "Unknown customer"
  const queue = tickets ? queueFor(tickets, tab) : []
  const openCount = tickets ? queueFor(tickets, "open").length : 0

  const choose = (id: string | null) => {
    inbox.select(id)
    setReply("")
    setShowDetails(false)
  }

  const send = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!reply.trim() || inbox.saving) return
    if (await inbox.reply(reply.trim())) setReply("")
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.mark} aria-hidden="true">C</div>
        <strong>CustoFlow</strong>
        <nav aria-label="Staff pages">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} aria-current={item.href === "/tickets" ? "page" : undefined}>{item.label}</Link>
          ))}
        </nav>
      </header>

      <div className={styles.body} data-selected={Boolean(selected)}>
        <aside className={styles.queue} aria-label="Requests">
          <h1>Inbox</h1>
          <div className={styles.tabs}>
            <button type="button" aria-pressed={tab === "open"} onClick={() => setTab("open")}>Open {openCount}</button>
            <button type="button" aria-pressed={tab === "resolved"} onClick={() => setTab("resolved")}>Resolved</button>
          </div>
          {!tickets && !inbox.loadError && (
            <div role="status" aria-label="Loading requests">
              {[0, 1, 2, 3].map((row) => <div key={row} className={styles.skeleton} />)}
            </div>
          )}
          {tickets && queue.length === 0 && (
            <p className={styles.muted}>{tab === "open" ? "Nothing waiting." : "No resolved requests yet."}</p>
          )}
          {queue.map((ticket) => (
            <button type="button" key={ticket.ticket_id} className={styles.item}
              aria-current={ticket.ticket_id === selected?.ticket_id ? "true" : undefined}
              onClick={() => choose(ticket.ticket_id)}>
              <span className={styles.itemTop}><strong>{name(ticket)}</strong><small>{age(ticket.created_at, Date.now())}</small></span>
              <span className={styles.issue}>{ticket.issue}</span>
              <span className={styles.badge} data-priority={ticket.priority}>{ticket.priority}</span>
            </button>
          ))}
        </aside>

        <main className={styles.thread}>
          {inbox.demo && (
            <div className={styles.note} role="status">Demo: your changes stay on your screen and reset when you refresh.</div>
          )}
          {inbox.loadError && <div className={styles.banner} role="alert">{inbox.loadError}</div>}
          {!selected ? (
            <div className={styles.empty}>
              <h2>{tickets && openCount === 0 ? "Nothing waiting" : "Pick a request"}</h2>
              <p className={styles.muted}>The assistant handles the other chats. Requests that need a person show up here.</p>
            </div>
          ) : (
            <>
              <div className={styles.threadHead}>
                <button type="button" className={`${styles.secondary} ${styles.back}`} onClick={() => choose(null)}>Back</button>
                <div className={styles.who}>
                  <strong>{name(selected)}</strong>
                  <small>{selected.issue}</small>
                </div>
                <button type="button" className={`${styles.secondary} ${styles.detailsToggle}`} aria-expanded={showDetails}
                  onClick={() => setShowDetails(!showDetails)}>Details</button>
                {isDone(selected.status)
                  ? <button type="button" className={styles.secondary} disabled={inbox.saving} onClick={() => inbox.setStatus("open")}>Reopen</button>
                  : <button type="button" className={styles.primary} disabled={inbox.saving} onClick={() => inbox.setStatus("resolved")}>Resolve</button>}
              </div>
              {inbox.actionError && <div className={styles.banner} role="alert">{inbox.actionError}</div>}
              <div className={styles.log} ref={log} role="log" aria-label="Conversation">
                <div className={styles.messages}>
                  {!inbox.messages && <p className={styles.muted} role="status">Loading conversation…</p>}
                  {inbox.messages?.length === 0 && <p className={styles.muted}>No messages in this conversation.</p>}
                  {inbox.messages?.map((message) => (
                    <div key={message.id} className={message.role === "user" ? styles.customer : styles.ours}>
                      {message.role === "assistant" && <strong>{message.human ? "Support team" : "Assistant"}</strong>}
                      {message.content}
                    </div>
                  ))}
                </div>
              </div>
              <form className={styles.composer} onSubmit={send}>
                <input aria-label={`Reply to ${name(selected)}`} placeholder="Write a reply" maxLength={5000}
                  value={reply} onChange={(event) => setReply(event.target.value)} />
                <button type="submit" className={styles.primary} disabled={!reply.trim() || inbox.saving}>Send</button>
              </form>
            </>
          )}
        </main>

        {selected && (
          <aside className={styles.details} data-open={showDetails} aria-label="Case details">
            <Details ticket={selected} order={inbox.order} summary={inbox.summary}
              otherRequests={tickets!.filter((t) => t.customer_id === selected.customer_id).length - 1} />
          </aside>
        )}
      </div>
    </div>
  )
}
