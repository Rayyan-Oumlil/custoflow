import Link from "next/link"
import { LanguageToggle } from "@/components/language"
import { MESSAGES } from "@/lib/i18n"
import { serverLang } from "@/lib/server-lang"
import styles from "./landing.module.css"

const WIRES = [
  "M330 110 C420 110 420 70 500 70",
  "M760 80 C850 80 850 120 920 120",
  "M630 120 C630 220 500 220 470 270",
  "M620 332 C634 336 646 336 660 334",
  "M850 338 C880 336 900 328 930 322",
]

export default async function LandingPage() {
  const t = MESSAGES[await serverLang()]
  const { landing, nav } = t
  const { flow } = landing
  return (
    <div className={styles.page}>
      <header className={styles.nav}>
        <div className={styles.brand}><span aria-hidden="true">C</span>CustoFlow</div>
        <nav aria-label={nav.label}>
          <Link href="/tickets">{nav.inbox}</Link>
          <Link href="/orders">{nav.orders}</Link>
          <Link href="/overview">{nav.dashboard}</Link>
        </nav>
        <LanguageToggle />
      </header>

      <div className={styles.hero}>
        <h1>{landing.heroA} <em>{landing.heroB}</em></h1>
        <p>{landing.intro}</p>
        <div className={styles.actions}>
          <Link href="/chat" className={styles.primary}>{landing.tryIt}</Link>
          <Link href="/tickets" className={styles.secondary}>{landing.staff}</Link>
        </div>
      </div>

      <div className={styles.stage}>
        <svg viewBox="0 0 1248 430" preserveAspectRatio="none" aria-hidden="true">
          {WIRES.map((path) => <path key={path} d={path} />)}
        </svg>
        <ol aria-label={landing.flowLabel}>
          <li className={styles.white}><span>{flow.customer[0]}</span><strong>{flow.customer[1]}</strong></li>
          <li><span>{flow.router[0]}</span><strong>{flow.router[1]}</strong></li>
          <li className={styles.lime}>
            <span>{flow.order[0]}</span><strong>{flow.order[1]}</strong><small>{flow.order[2]}</small>
            <b aria-hidden="true"><i /><i /><i /><i /></b>
          </li>
          <li className={styles.pink}><span>{flow.sentiment[0]}</span><strong>{flow.sentiment[1]}</strong></li>
          <li className={styles.pink}><span>{flow.escalation[0]}</span><strong>{flow.escalation[1]}</strong></li>
          <li className={styles.white}><span>{flow.team[0]}</span><strong>{flow.team[1]}</strong></li>
        </ol>
      </div>

      <div className={styles.ticker} aria-hidden="true">
        <div>
          {[0, 1].map((copy) => (
            <ul key={copy}>{landing.questions.map((question) => <li key={question}>{question}</li>)}</ul>
          ))}
        </div>
      </div>

      <div className={styles.sides}>
        <section className={styles.side}>
          <h2>{landing.customerTitle}</h2>
          <p>{landing.customerText}</p>
          <span className={styles.mine}>{landing.customerAsk}</span>
          <span className={styles.theirs}>{landing.customerReply}</span>
        </section>
        <section className={`${styles.side} ${styles.team}`}>
          <h2>{landing.teamTitle}</h2>
          <p>{landing.teamText}</p>
          <span className={styles.ticket}><b>Liam Gagnon</b>{landing.teamA}<i data-tone="urgent">{t.priority.urgent}</i></span>
          <span className={styles.ticket}><b>Daniel Okafor</b>{landing.teamB}<i>{t.priority.high}</i></span>
        </section>
      </div>

      <footer className={styles.end}>
        <h2>{landing.endA} <em>{landing.endB}</em></h2>
        <Link href="/chat" className={styles.primary}>{landing.open}</Link>
        <small>{landing.note}</small>
      </footer>
    </div>
  )
}
