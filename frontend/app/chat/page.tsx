"use client"

import { Fragment, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { LanguageToggle, useLanguage } from "@/components/language"
import { asUtc, conversationTopic, findOrderId, type ChatMessage } from "@/lib/chat"
import { customerName } from "@/lib/demo-customers"
import { shortDate } from "@/lib/i18n"
import { Gate, OrderCard, Start, Working } from "./parts"
import { useChat, type Conversation } from "./use-chat"
import styles from "./chat.module.css"

export default function ChatPage() {
  const { lang, t } = useLanguage()
  const chat = useChat()
  const [input, setInput] = useState("")
  const [showHistory, setShowHistory] = useState(false)
  const log = useRef<HTMLDivElement>(null)

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [chat.messages.length, chat.sending, chat.order, chat.waiting, chat.failed])

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (chat.send(input)) setInput("")
  }

  const choose = (id: string | null) => {
    chat.open(id)
    setShowHistory(false)
  }

  const date = (c: Conversation) => (c.created_at ? shortDate(lang, asUtc(c.created_at)) : "")
  const title = (c: Conversation) =>
    conversationTopic(c.name) ?? (c.created_at ? `${t.chat.chatOn} ${date(c)}` : t.chat.untitled)

  // The card sits under the last message that mentions the order
  const orderAnchor = chat.order
    ? [...chat.messages].reverse().find((m) => m.content.includes(chat.order!.order_id))?.id
    : undefined
  const firstHuman = chat.messages.find((m) => m.human)?.id

  const bubble = (message: ChatMessage) => (
    <Fragment key={message.id}>
      {message.id === firstHuman && <div className={styles.divider}>{t.chat.personJoined}</div>}
      <div className={message.role === "user" ? styles.mine : styles.theirs}>
        {message.human && <strong>{t.chat.team}</strong>}
        {message.content}
      </div>
      {message.id === orderAnchor && chat.order && <OrderCard order={chat.order} />}
    </Fragment>
  )

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.mark} aria-label={t.nav.home}>C</Link>
        <div className={styles.brand}>
          <strong>CustoFlow</strong>
          <small data-online={chat.online}>
            {!chat.online ? t.chat.offline
              : chat.customerId ? `${t.chat.signedInAs} ${customerName(chat.customerId, t.inbox.guest)}` : t.chat.ready}
          </small>
        </div>
        <LanguageToggle className={styles.ghost} />
        {chat.customerId && (
          <>
            <button type="button" className={`${styles.ghost} ${styles.historyToggle}`} aria-expanded={showHistory}
              onClick={() => setShowHistory(!showHistory)}>{t.chat.chats}</button>
            <button type="button" className={`${styles.ghost} ${styles.signOut}`} onClick={chat.signOut}>{t.chat.switch}</button>
          </>
        )}
        <Link href="/tickets" className={`${styles.ghost} ${styles.staffLink}`}>{t.chat.staffView}</Link>
      </header>

      {!chat.ready ? null : !chat.customerId ? <Gate onSubmit={chat.signIn} /> : (
        <div className={styles.body}>
          <nav className={styles.history} data-open={showHistory} aria-label={t.chat.history}>
            <button type="button" className={styles.secondary} onClick={() => choose(null)}>{t.chat.newChat}</button>
            {chat.conversations.map((c) => (
              <button type="button" key={c.session_id} className={styles.conversation}
                aria-current={c.session_id === chat.sessionId ? "true" : undefined} onClick={() => choose(c.session_id)}>
                <strong>{title(c)}</strong>
                <small>{date(c)}{c.is_active === false && ` · ${t.chat.closedTag}`}</small>
              </button>
            ))}
            <Link href="/tickets" className={`${styles.secondary} ${styles.drawerOnly}`}>{t.chat.staffView}</Link>
            <button type="button" className={`${styles.secondary} ${styles.drawerOnly}`} onClick={() => { setShowHistory(false); chat.signOut() }}>
              {t.chat.switch}
            </button>
          </nav>

          <main className={styles.main}>
            {!chat.online && <div className={styles.banner} role="alert">{t.chat.offlineBanner}</div>}
            {chat.loadError && (
              <div className={styles.banner} role="alert">{chat.loadError === "list" ? t.chat.listError : t.chat.threadError}</div>
            )}
            <div className={styles.log} ref={log} role="log" aria-live="polite" aria-label={t.chat.messages}>
              {chat.messages.length === 0 && !chat.loading
                ? <Start onPick={chat.send} />
                : <div className={styles.thread}>
                    {chat.messages.map(bubble)}
                    {chat.sending && <Working orderId={findOrderId(chat.sending)} />}
                    {chat.waiting && <div className={styles.divider} role="status">{t.chat.waiting}</div>}
                    {chat.handedOver && (
                      <div className={styles.hint}>{t.chat.staffHint} <Link href="/tickets">{t.chat.staffLink}</Link></div>
                    )}
                    {chat.failed && (
                      <div className={styles.failed} role="alert">
                        {t.chat[chat.failed]}
                        <button type="button" className={styles.secondary} onClick={chat.retry}>{t.chat.retry}</button>
                      </div>
                    )}
                  </div>}
            </div>
            {chat.closed ? (
              <div className={styles.composer}>
                <span className={styles.closed}>{t.chat.closed}</span>
                <button type="button" className={styles.primary} onClick={() => choose(null)}>{t.chat.startNew}</button>
              </div>
            ) : (
              <form className={styles.composer} onSubmit={submit}>
                <input className={styles.input} aria-label={t.chat.message} placeholder={t.chat.placeholder} maxLength={5000}
                  value={input} onChange={(event) => setInput(event.target.value)} />
                <button type="submit" className={styles.send} aria-label={t.chat.send}
                  disabled={!input.trim() || Boolean(chat.sending) || !chat.online}>
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
                </button>
              </form>
            )}
          </main>
        </div>
      )}
    </div>
  )
}
