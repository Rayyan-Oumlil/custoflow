"use client"

import { useEffect, useRef, useState } from "react"
import { age, isDone, queueFor, type InboxTicket, type QueueTab } from "@/lib/inbox"
import { customerName } from "@/lib/demo-customers"
import { DemoNote } from "@/components/demo-note"
import { useLanguage } from "@/components/language"
import { StaffHeader } from "@/components/staff-header"
import { Details } from "./details"
import { useInbox } from "./use-inbox"
import styles from "./inbox.module.css"

export default function InboxPage() {
  const { t } = useLanguage()
  const inbox = useInbox()
  const [tab, setTab] = useState<QueueTab>("open")
  const [reply, setReply] = useState("")
  const [showDetails, setShowDetails] = useState(false)
  const log = useRef<HTMLDivElement>(null)
  const { tickets, selected } = inbox

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [inbox.messages?.length, selected?.ticket_id])

  const name = (ticket: InboxTicket) => customerName(ticket.customer_id, t.inbox.guest)
  const queue = tickets ? queueFor(tickets, tab) : []
  const openCount = tickets ? queueFor(tickets, "open").length : 0

  const choose = (id: string | null) => {
    inbox.select(id)
    setReply("")
    setShowDetails(false)
  }

  const suggest = async () => {
    const text = await inbox.draft()
    if (text) setReply(text)
  }

  const send = async (event?: React.FormEvent) => {
    event?.preventDefault()
    if (!reply.trim() || inbox.saving) return
    if (await inbox.reply(reply.trim())) setReply("")
  }

  return (
    <div className={styles.page}>
      <StaffHeader />

      <div className={styles.body} data-selected={Boolean(selected)}>
        <aside className={styles.queue} aria-label={t.inbox.requests}>
          <h1>{t.inbox.title}</h1>
          <div className={styles.tabs}>
            <button type="button" aria-pressed={tab === "open"} onClick={() => setTab("open")}>{t.inbox.open} {tickets && openCount}</button>
            <button type="button" aria-pressed={tab === "resolved"} onClick={() => setTab("resolved")}>{t.inbox.resolved}</button>
          </div>
          {!tickets && !inbox.queueFailed && (
            <div role="status" aria-label={t.inbox.loading}>
              {[0, 1, 2, 3].map((row) => <div key={row} className={styles.skeleton} />)}
            </div>
          )}
          {tickets && queue.length === 0 && (
            <p className={styles.muted}>{tab === "open" ? t.inbox.nothing : t.inbox.noneResolved}</p>
          )}
          {queue.map((ticket) => (
            <button type="button" key={ticket.ticket_id} className={styles.item}
              aria-current={ticket.ticket_id === selected?.ticket_id ? "true" : undefined}
              onClick={() => choose(ticket.ticket_id)}>
              <span className={styles.itemTop}><strong>{name(ticket)}</strong><small>{age(ticket.created_at, Date.now(), t.inbox)}</small></span>
              <span className={styles.issue}>{ticket.issue}</span>
              <span className={styles.badge} data-priority={ticket.priority}>{t.priority[ticket.priority] ?? ticket.priority}</span>
            </button>
          ))}
          <DemoNote className={styles.demoNote} />
        </aside>

        <main className={styles.thread}>
          {(inbox.queueFailed || inbox.threadFailed) && (
            <div className={styles.banner} role="alert">{inbox.queueFailed ? t.inbox.loadError : t.inbox.threadError}</div>
          )}
          {!selected ? (
            <div className={styles.empty}>
              <h2>{tickets && openCount === 0 ? t.inbox.empty : t.inbox.pick}</h2>
              <p className={styles.muted}>{t.inbox.hint}</p>
            </div>
          ) : (
            <>
              <div className={styles.threadHead}>
                <button type="button" className={`${styles.secondary} ${styles.back}`} onClick={() => choose(null)}>{t.inbox.back}</button>
                <div className={styles.who}>
                  <strong>{name(selected)}</strong>
                  <small>{selected.issue}</small>
                </div>
                <button type="button" className={`${styles.secondary} ${styles.detailsToggle}`} aria-expanded={showDetails}
                  onClick={() => setShowDetails(!showDetails)}>{t.inbox.details}</button>
                {isDone(selected.status)
                  ? <button type="button" className={styles.secondary} disabled={inbox.saving} onClick={() => inbox.setStatus("open")}>{t.inbox.reopen}</button>
                  : <button type="button" className={styles.primary} disabled={inbox.saving} onClick={() => inbox.setStatus("resolved")}>{t.inbox.resolve}</button>}
              </div>
              {inbox.draftFailed && <div className={styles.banner} role="alert">{t.inbox.draftError}</div>}
              {inbox.saveFailed && <div className={styles.banner} role="alert">{t.inbox.saveError}</div>}
              <div className={styles.log} ref={log} role="log" aria-label={t.inbox.conversation}>
                <div className={styles.messages}>
                  {!inbox.messages && <p className={styles.muted} role="status">{t.inbox.loadingThread}</p>}
                  {inbox.messages?.length === 0 && <p className={styles.muted}>{t.inbox.noMessages}</p>}
                  {inbox.messages?.map((message) => (
                    <div key={message.id} className={message.role === "user" ? styles.customer : styles.ours}>
                      {message.role === "assistant" && <strong>{message.human ? t.inbox.team : t.inbox.assistant}</strong>}
                      {message.photo && <img src={message.photo} alt={t.chat.photoAlt} className={styles.photo} />}
                      {message.content}
                    </div>
                  ))}
                </div>
              </div>
              <form className={styles.composer} onSubmit={send}>
                <button type="button" className={styles.secondary} disabled={inbox.drafting} onClick={suggest}>
                  {inbox.drafting ? t.inbox.drafting : t.inbox.suggest}
                </button>
                <textarea aria-label={`${t.inbox.replyTo} ${name(selected)}`} placeholder={t.inbox.placeholder} maxLength={5000}
                  rows={reply.length > 60 ? 5 : 1} value={reply} onChange={(event) => setReply(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                      event.preventDefault()
                      send()
                    }
                  }} />
                <button type="submit" className={styles.primary} disabled={!reply.trim() || inbox.saving}>{t.inbox.send}</button>
              </form>
            </>
          )}
        </main>

        {selected && (
          <aside className={styles.details} data-open={showDetails} aria-label={t.inbox.caseDetails}>
            <button type="button" className={`${styles.secondary} ${styles.detailsClose}`} onClick={() => setShowDetails(false)}>{t.inbox.close}</button>
            <Details ticket={selected} order={inbox.order} summary={inbox.summary} onReturnMoved={inbox.loadOrder}
              otherRequests={tickets!.filter((other) => other.customer_id === selected.customer_id).length - 1} />
          </aside>
        )}
      </div>
    </div>
  )
}
