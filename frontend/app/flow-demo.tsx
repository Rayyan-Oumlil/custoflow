"use client"

import { useEffect, useState } from "react"
import { advance, delayFor, LAST_STEP, type FlowState } from "@/lib/flow"
import styles from "./landing.module.css"

const SCENES = [
  { chip: "Where's my order?", message: "Where are my headphones??", who: "Maya Tremblay",
    route: "That's an order question.", agent: "Order agent", work: "Looking up order 48213",
    result: "On its way.", detail: "Sony WH-1000XM5 · $449.99", tone: "good" },
  { chip: "Can I return this?", message: "Can I return my keyboard?", who: "Sofia Marchetti",
    route: "That's a policy question.", agent: "FAQ agent", work: "Reading the returns policy",
    result: "Answered.", detail: "From the knowledge base", tone: "good" },
  { chip: "Charged twice!", message: "You charged me TWICE.", who: "Isabelle Roy",
    route: "She sounds upset.", agent: "Sentiment agent", work: "Marking this urgent",
    result: "A person is on it.", detail: "Urgent request in the team inbox", tone: "urgent" },
  { chip: "Change my address", message: "I moved. New address please.", who: "Daniel Okafor",
    route: "Needs a human yes.", agent: "Escalation agent", work: "Opening a request",
    result: "Sent to the team.", detail: "High priority, before the chair ships", tone: "high" },
] as const

export function FlowDemo() {
  const [state, setState] = useState<FlowState>({ scene: 0, step: 0 })
  const [auto, setAuto] = useState(true)
  const [still, setStill] = useState(false)

  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  }, [])

  useEffect(() => {
    if (still) return
    const timer = setTimeout(() => setState((s) => advance(s, auto, SCENES.length)), delayFor(state.step))
    return () => clearTimeout(timer)
  }, [state, auto, still])

  const pick = (scene: number) => {
    setAuto(false)
    setState({ scene, step: still ? LAST_STEP : 0 })
  }

  const scene = SCENES[state.scene]
  const step = still ? LAST_STEP : state.step
  const node = (index: number, label: string, title: string, note: string) => (
    <li className={styles.node} data-on={step >= index} data-now={step === index} data-tone={index === 3 ? scene.tone : undefined}>
      <span className={styles.label}>{label}</span>
      <strong key={`${state.scene}-${title}`}>{title}</strong>
      <small>{note}</small>
    </li>
  )

  return (
    <section className={styles.demo} aria-label="How a message is handled">
      <div className={styles.chips}>
        <span>Pick a problem:</span>
        {SCENES.map((item, index) => (
          <button type="button" key={item.chip} aria-pressed={state.scene === index} onClick={() => pick(index)}>{item.chip}</button>
        ))}
        {!still && (
          <button type="button" className={styles.play} onClick={() => setAuto(!auto)}>{auto ? "Pause" : "Play all"}</button>
        )}
      </div>
      <ol className={styles.flow}>
        {node(0, scene.who, scene.message, "Customer")}
        {node(1, "Orchestrator", scene.route, "Picks who answers")}
        {node(2, scene.agent, scene.work, "Does the work")}
        {node(3, "Outcome", scene.result, scene.detail)}
      </ol>
    </section>
  )
}
