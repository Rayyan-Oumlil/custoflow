import type { Metadata } from "next"
import Link from "next/link"
import { Inter, Space_Grotesk } from "next/font/google"
import styles from "./landing.module.css"

const body = Inter({ subsets: ["latin"], variable: "--chat-body" })
const display = Space_Grotesk({ subsets: ["latin"], variable: "--chat-display" })

export const metadata: Metadata = {
  title: "CustoFlow · AI customer support",
  description: "AI support that answers customers, looks up their orders, and hands over to a person.",
}

const QUESTIONS = ["Where's my order?", "I was charged twice", "Can I return this?", "Change my address", "Get me a human"]

const WIRES = [
  "M330 110 C420 110 420 70 500 70",
  "M760 80 C850 80 850 120 920 120",
  "M630 120 C630 220 500 220 470 270",
  "M620 332 C634 336 646 336 660 334",
  "M850 338 C880 336 900 328 930 322",
]

export default function LandingPage() {
  return (
    <div className={`${styles.page} ${body.variable} ${display.variable}`}>
      <header className={styles.nav}>
        <div className={styles.brand}><span aria-hidden="true">C</span>CustoFlow</div>
        <nav aria-label="Staff pages">
          <Link href="/tickets">Inbox</Link>
          <Link href="/orders">Orders</Link>
          <Link href="/overview">Dashboard</Link>
        </nav>
      </header>

      <div className={styles.hero}>
        <h1>Support that <em>flows.</em></h1>
        <p>One message in. The right agent answers, checks the order, and calls a person when it should.</p>
        <div className={styles.actions}>
          <Link href="/chat" className={styles.primary}>Try it as a customer →</Link>
          <Link href="/tickets" className={styles.secondary}>See what staff see</Link>
        </div>
      </div>

      <div className={styles.stage}>
        <svg viewBox="0 0 1248 430" preserveAspectRatio="none" aria-hidden="true">
          {WIRES.map((path) => <path key={path} d={path} />)}
        </svg>
        <ol aria-label="How a message is handled">
          <li className={styles.white}><span>Maya, just now</span><strong>Where are my headphones??</strong></li>
          <li><span>Orchestrator</span><strong>That&apos;s an order question.</strong></li>
          <li className={styles.lime}>
            <span>Order agent · #48213</span><strong>On its way.</strong><small>Sony WH-1000XM5</small>
            <b aria-hidden="true"><i /><i /><i /><i /></b>
          </li>
          <li className={styles.pink}><span>Sentiment agent</span><strong>Sounds worried. Keep an eye on it.</strong></li>
          <li className={styles.pink}><span>Escalation</span><strong>Opens a ticket.</strong></li>
          <li className={styles.white}><span>Your team</span><strong>Jumps in with the whole story.</strong></li>
        </ol>
      </div>

      <div className={styles.ticker} aria-hidden="true">
        <div>
          {[0, 1].map((copy) => (
            <ul key={copy}>{QUESTIONS.map((question) => <li key={question}>{question}</li>)}</ul>
          ))}
        </div>
      </div>

      <div className={styles.sides}>
        <section className={styles.side}>
          <h2>For the customer: an answer.</h2>
          <p>Type like you&apos;d text a friend.</p>
          <span className={styles.mine}>Can I still change the address?</span>
          <span className={styles.theirs}>Yes. It hasn&apos;t shipped yet.</span>
        </section>
        <section className={`${styles.side} ${styles.team}`}>
          <h2>For the team: no digging.</h2>
          <p>Urgent first, with the order attached.</p>
          <span className={styles.ticket}><b>Liam Gagnon</b>Monitor still not here<i data-tone="urgent">Urgent</i></span>
          <span className={styles.ticket}><b>Daniel Okafor</b>New delivery address<i>High</i></span>
        </section>
      </div>

      <footer className={styles.end}>
        <h2>Go on. <em>Complain.</em></h2>
        <Link href="/chat" className={styles.primary}>Open the chat →</Link>
        <small>A live demo with made-up customers. No sign-up.</small>
      </footer>
    </div>
  )
}
