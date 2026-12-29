"use client"

import { Fragment, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { conversationTitle, findOrderId, shortDate, type ChatMessage } from "@/lib/chat"
import { customerName } from "@/lib/demo-customers"
import { Gate, OrderCard, Start } from "./parts"
import { useChat } from "./use-chat"
import styles from "./chat.module.css"

export default function ChatPage() {
  const chat = useChat()
  const [input, setInput] = useState("")
  const [showHistory, setShowHistory] = useState(false)
  const log = useRef<HTMLDivElement>(null)

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [chat.messages.length, chat.sending, chat.order])

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (chat.send(input)) setInput("")
  }

  const choose = (id: string | null) => {
    chat.open(id)
    setShowHistory(false)
  }

  // The card sits under the last message that mentions the order
  const orderAnchor = chat.order
    ? [...chat.messages].reverse().find((m) => m.content.includes(chat.order!.order_id))?.id
    : undefined
  const firstHuman = chat.messages.find((m) => m.human)?.id
  const checking = chat.sending ? findOrderId(chat.sending) : null

  const bubble = (message: ChatMessage) => (
    <Fragment key={message.id}>
      {message.id === firstHuman && <div className={styles.divider}>A person joined</div>}
      <div className={message.role === "user" ? styles.mine : styles.theirs}>
        {message.human && <strong>Support team</strong>}
        {message.content}
      </div>
      {chat.failed[message.id] && (
        <div className={styles.failed} role="alert">
          {chat.failed[message.id]}
          <button type="button" className={styles.secondary} onClick={() => chat.retry(message)}>Retry</button>
        </div>
      )}
      {message.id === orderAnchor && chat.order && <OrderCard order={chat.order} />}
    </Fragment>
  )

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.mark} aria-hidden="true">C</div>
        <div className={styles.brand}>
          <strong>CustoFlow</strong>
          <small data-online={chat.online}>
            {!chat.online ? "Offline" : chat.customerId ? `Signed in as ${customerName(chat.customerId)}` : "Here to help"}
          </small>
        </div>
        {chat.customerId && (
          <>
            <button type="button" className={`${styles.ghost} ${styles.historyToggle}`} aria-expanded={showHistory}
              onClick={() => setShowHistory(!showHistory)}>Chats</button>
            <button type="button" className={`${styles.ghost} ${styles.signOut}`} onClick={chat.signOut}>Switch customer</button>
          </>
        )}
        <Link href="/tickets" className={styles.ghost}>Staff view</Link>
      </header>

      {!chat.customerId ? <Gate onSubmit={chat.signIn} /> : (
        <div className={styles.body}>
          <nav className={styles.history} data-open={showHistory} aria-label="Your conversations">
            <button type="button" className={styles.secondary} onClick={() => choose(null)}>New conversation</button>
            {chat.conversations.map((c) => (
              <button type="button" key={c.session_id} className={styles.conversation}
                aria-current={c.session_id === chat.sessionId ? "true" : undefined} onClick={() => choose(c.session_id)}>
                <strong>{conversationTitle(c.name, c.created_at)}</strong>
                <small>{c.created_at && shortDate(c.created_at)}{c.is_active === false && " · Closed"}</small>
              </button>
            ))}
            <button type="button" className={`${styles.secondary} ${styles.drawerSignOut}`} onClick={chat.signOut}>Switch customer</button>
          </nav>

          <div className={styles.main}>
            {!chat.online && <div className={styles.banner} role="alert">You are offline. Reconnect to send messages.</div>}
            {chat.loadError && <div className={styles.banner} role="alert">{chat.loadError}</div>}
            <div className={styles.log} ref={log} role="log" aria-live="polite" aria-label="Messages">
              {chat.messages.length === 0 && !chat.sending
                ? <Start onPick={chat.send} />
                : <div className={styles.thread}>
                    {chat.messages.map(bubble)}
                    {chat.sending && (
                      <div className={styles.working} role="status">
                        {checking ? `Checking order ${checking}…` : "Working on it…"}
                      </div>
                    )}
                  </div>}
            </div>
            {chat.closed ? (
              <div className={styles.composer}>
                <span className={styles.closed}>This conversation is closed.</span>
                <button type="button" className={styles.primary} onClick={() => choose(null)}>Start a new one</button>
              </div>
            ) : (
              <form className={styles.composer} onSubmit={submit}>
                <input className={styles.input} aria-label="Message" placeholder="Ask anything" maxLength={5000}
                  value={input} onChange={(event) => setInput(event.target.value)} />
                <button type="submit" className={styles.send} aria-label="Send message"
                  disabled={!input.trim() || Boolean(chat.sending) || !chat.online}>
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
