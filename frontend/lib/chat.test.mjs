import { test } from "node:test"
import assert from "node:assert/strict"
import {
  asUtc, conversationTopic, currentOrderId, findOrderId, isSaved, lastId, ownOrder, timelineStep, toMessages,
} from "./chat.ts"

test("findOrderId returns the order a message leads with", () => {
  assert.equal(findOrderId("Your active order is 48213. Order #47102 was delivered."), "48213")
})

test("currentOrderId follows the newest message that names an order", () => {
  const messages = [{ content: "about 47102" }, { content: "now 48213, earlier 47102" }, { content: "thanks" }]
  assert.equal(currentOrderId(messages), "48213")
  assert.equal(currentOrderId([{ content: "hello" }]), null)
})

test("findOrderId ignores prices, tracking numbers and customer ids", () => {
  assert.equal(findOrderId("it cost $449.99, tracking 1Z84F2A90312, I am cust_001"), null)
})

test("ownOrder hides another customer's order", () => {
  const order = { order_id: "48213", customer_id: "cust_001", status: "delivering" }
  assert.equal(ownOrder(order, "CUST_001"), order)
  assert.equal(ownOrder(order, "cust_002"), null)
  assert.equal(ownOrder({ order_id: "1", status: "shipped" }, "cust_001"), null)
})

test("timelineStep maps statuses and has no step for cancelled or unknown", () => {
  assert.equal(timelineStep("processing"), 0)
  assert.equal(timelineStep("shipped"), 1)
  assert.equal(timelineStep("delivering"), 2)
  assert.equal(timelineStep("delivery_soon"), 2)
  assert.equal(timelineStep("delivered"), 3)
  assert.equal(timelineStep("cancelled"), null)
  assert.equal(timelineStep("lost"), null)
})

test("toMessages flags replies written by a person", () => {
  const [a, b] = toMessages([
    { role: "assistant", content: "Hi", metadata: { agent: "order_agent" } },
    { role: "assistant", content: "Alex here", metadata: { is_human_agent: true } },
  ])
  assert.equal(a.human, false)
  assert.equal(b.human, true)
})

test("asUtc adds the zone the server leaves out", () => {
  assert.equal(asUtc("2026-12-29T02:27:12"), "2026-12-29T02:27:12Z")
  assert.equal(asUtc("2026-12-29T02:27:12Z"), "2026-12-29T02:27:12Z")
})

test("isSaved finds the message once the server has it, not an older identical one", () => {
  const saved = toMessages([{ id: 4, role: "user", content: "hello" }, { id: 5, role: "assistant", content: "Hi" }])
  const outgoing = { text: "hello", after: lastId(saved) }
  assert.equal(isSaved(outgoing, saved), false)
  assert.equal(isSaved(outgoing, [...saved, ...toMessages([{ id: 6, role: "user", content: "hello " }])]), true)
})

test("lastId is 0 for an empty conversation", () => {
  assert.equal(lastId([]), 0)
})

test("conversationTopic never shows a session id", () => {
  assert.equal(conversationTopic("Where is my order"), "Where is my order")
  assert.equal(conversationTopic("Maya Tremblay · Charger warranty"), "Charger warranty")
  assert.equal(conversationTopic("Session ab12cd34"), null)
  assert.equal(conversationTopic(undefined), null)
})
