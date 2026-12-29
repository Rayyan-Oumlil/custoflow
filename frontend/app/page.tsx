import type { Metadata } from "next"
import Link from "next/link"
import { Inter, Space_Grotesk } from "next/font/google"
import { FlowDemo } from "./flow-demo"
import { Spotlight } from "./spotlight"
import styles from "./landing.module.css"

const body = Inter({ subsets: ["latin"], variable: "--chat-body" })
const display = Space_Grotesk({ subsets: ["latin"], variable: "--chat-display" })

export const metadata: Metadata = {
  title: "CustoFlow · AI customer support",
  description: "AI support that answers customers, looks up their orders, and hands over to a person.",
}

const QUESTIONS = ["Where's my order?", "I was charged twice", "Can I return this?", "Change my address", "Get me a human"]

export default function LandingPage() {
  return (
    <Spotlight className={`${styles.page} ${body.variable} ${display.variable}`}>
      <header className={styles.nav}>
        <div className={styles.brand}><span aria-hidden="true">C</span>CustoFlow</div>
        <nav aria-label="Staff pages">
          <Link href="/tickets">Inbox</Link>
          <Link href="/orders">Orders</Link>
          <Link href="/overview">Dashboard</Link>
        </nav>
      </header>

      <div className={styles.hero}>
        <h1><span>Support that</span> <em>flows.</em></h1>
        <p>One message in. The right agent answers, checks the order, and calls a person when it should.</p>
        <div className={styles.actions}>
          <Link href="/chat" className={styles.primary}>Try it as a customer →</Link>
          <Link href="/tickets" className={styles.secondary}>See what staff see</Link>
        </div>
      </div>

      <FlowDemo />

      <div className={styles.ticker} aria-hidden="true">
        <div>
          {[0, 1].map((copy) => (
            <ul key={copy}>{QUESTIONS.map((question) => <li key={question}>{question}</li>)}</ul>
          ))}
        </div>
      </div>

      <div className={styles.sides}>
        <Link href="/chat" className={styles.side}>
          <h2>For the customer: an answer.</h2>
          <p>Type like you&apos;d text a friend.</p>
          <span className={styles.mine}>Can I still change the address?</span>
          <span className={styles.theirs}>It hasn&apos;t shipped yet, so yes. The team will confirm it.</span>
        </Link>
        <Link href="/tickets" className={`${styles.side} ${styles.team}`}>
          <h2>For the team: no digging.</h2>
          <p>Urgent first, with the order attached.</p>
          <span className={styles.ticket}><b>Liam Gagnon</b>Monitor still not here<i data-tone="urgent">Urgent</i></span>
          <span className={styles.ticket}><b>Daniel Okafor</b>New delivery address<i data-tone="high">High</i></span>
        </Link>
      </div>

      <footer className={styles.end}>
        <h2>Go on. <em>Complain.</em></h2>
        <Link href="/chat" className={styles.primary}>Open the chat →</Link>
        <small>A live demo with made-up customers. No sign-up.</small>
      </footer>
    </Spotlight>
  )
}
