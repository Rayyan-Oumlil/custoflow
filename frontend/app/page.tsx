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

const POINTS = [
  { title: "Ask about an order", text: "The assistant looks it up and shows where it is." },
  { title: "Ask for a person", text: "It opens a request so the support team can step in." },
  { title: "Work the inbox", text: "Staff see the conversation, the order and the customer in one place." },
]

export default function LandingPage() {
  return (
    <div className={`${styles.page} ${body.variable} ${display.variable}`}>
      <div className={styles.inner}>
        <div className={styles.brand}><span aria-hidden="true">C</span>CustoFlow</div>
        <h1>Support that answers, checks orders, and knows when to get a person<em>.</em></h1>
        <p>Try it both ways: as a customer asking for help, then as the agent who picks it up.</p>
        <div className={styles.actions}>
          <Link href="/chat" className={styles.primary}>Try the chat</Link>
          <Link href="/tickets" className={styles.secondary}>See the staff inbox</Link>
        </div>
        <ul>
          {POINTS.map((point) => (
            <li key={point.title}><strong>{point.title}</strong>{point.text}</li>
          ))}
        </ul>
        <small>This is a demo. The customers and orders are made up.</small>
      </div>
    </div>
  )
}
