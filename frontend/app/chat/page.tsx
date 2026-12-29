"use client"

import { Fragment, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { LanguageToggle, useLanguage } from "@/components/language"
import { asUtc, conversationTopic, findOrderId, type ChatMessage } from "@/lib/chat"
import { customerName } from "@/lib/demo-customers"
import { shortDate } from "@/lib/i18n"
import { PHOTO_TYPES, shrinkPhoto } from "@/lib/photo"
import { Gate, OrderCard, Rate, Start, Working } from "./parts"
import { useChat, type Conversation } from "./use-chat"
import styles from "./chat.module.css"

export default function ChatPage() {
  const { lang, t } = useLanguage()
  const chat = useChat()
  const [input, setInput] = useState("")
  const [photo, setPhoto] = useState<string | null>(null)
  const [photoFailed, setPhotoFailed] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const log = useRef<HTMLDivElement>(null)

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [chat.messages.length, chat.sending, chat.order, chat.waiting, chat.failed])

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!chat.send(input.trim() || (photo ? t.chat.photoOnly : ""), photo ?? undefined)) return
    setInput("")
    setPhoto(null)
  }

  const attach = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = "" // so the same photo can be picked again
    if (!file) return
    setPhotoFailed(false)
    try {
      setPhoto(await shrinkPhoto(file))
    } catch {
      setPhotoFailed(true)
    }
  }

  const choose = (id: string | null) => {
    chat.open(id)
    setPhoto(null)
    setPhotoFailed(false)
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
        {message.photo && <img src={message.photo} alt={t.chat.photoAlt} className={styles.photo} />}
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
                ? <Start onPick={(text) => chat.send(text)} />
                : <div className={styles.thread}>
                    {chat.messages.map(bubble)}
                    {chat.sending && <Working orderId={findOrderId(chat.sending)} />}
                    {chat.waiting && <div className={styles.divider} role="status">{t.chat.waiting}</div>}
                    {chat.handedOver && (
                      <div className={styles.hint}>{t.chat.staffHint} <Link href="/tickets">{t.chat.staffLink}</Link></div>
                    )}
                    {chat.rateable && !chat.closed && (
                      <Rate key={chat.sessionId} sessionId={chat.sessionId!} onPerson={() => chat.send(t.chat.tiles[3].text)} />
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
              <>
              {(photo || photoFailed) && (
                <div className={styles.attached} role="status">
                  {photo && <img src={photo} alt={t.chat.photoAlt} />}
                  <span>{photoFailed ? t.chat.photoFailed : t.chat.photoReady}</span>
                  <button type="button" className={styles.secondary} onClick={() => { setPhoto(null); setPhotoFailed(false) }}>{t.chat.photoRemove}</button>
                </div>
              )}
              <form className={styles.composer} onSubmit={submit}>
                <label className={styles.attach} title={t.chat.photoAdd}>
                  <input type="file" accept={PHOTO_TYPES} aria-label={t.chat.photoAdd} onChange={attach} />
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
                </label>
                <input className={styles.input} aria-label={t.chat.message} placeholder={t.chat.placeholder} maxLength={5000}
                  value={input} onChange={(event) => setInput(event.target.value)} />
                <button type="submit" className={styles.send} aria-label={t.chat.send}
                  disabled={(!input.trim() && !photo) || Boolean(chat.sending) || !chat.online}>
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
                </button>
              </form>
              </>
            )}
          </main>
        </div>
      )}
    </div>
  )
}
