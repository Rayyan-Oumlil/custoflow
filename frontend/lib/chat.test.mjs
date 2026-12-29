import { test } from "node:test"
import assert from "node:assert/strict"
import {
  conversationTitle, currentOrderId, findOrderId, mergeMessages, ownOrder, timelineStep, toMessages,
} from "./chat.ts"

const at = (s) => `2026-12-29T10:00:${s}Z`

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
  assert.equal(timelineStep("delivered"), 3)
  assert.equal(timelineStep("cancelled"), null)
  assert.equal(timelineStep("lost"), null)
})

test("toMessages flags replies written by a person", () => {
  const [a, b] = toMessages([
    { role: "assistant", content: "Hi", timestamp: at("01"), metadata: { agent: "order_agent" } },
    { role: "assistant", content: "Alex here", timestamp: at("02"), metadata: { is_human_agent: true } },
  ])
  assert.equal(a.human, false)
  assert.equal(b.human, true)
})

test("toMessages reads server times without a zone as UTC", () => {
  const [a] = toMessages([{ role: "user", content: "Hi", timestamp: "2026-12-29T02:27:12" }])
  assert.equal(a.timestamp, "2026-12-29T02:27:12Z")
})

test("mergeMessages drops a local copy once the server has it", () => {
  const local = [{ id: "local_1", role: "user", content: "Hello", timestamp: at("01"), human: false }]
  const server = [{ id: "s1", role: "user", content: "hello ", timestamp: at("04"), human: false }]
  assert.deepEqual(mergeMessages(local, server).map((m) => m.id), ["s1"])
})

test("mergeMessages keeps a repeated message that the server has not saved yet", () => {
  const server = [{ id: "s1", role: "user", content: "hello", timestamp: at("00"), human: false }]
  const local = [...server, { id: "local_2", role: "user", content: "hello", timestamp: at("40"), human: false }]
  assert.deepEqual(mergeMessages(local, server).map((m) => m.id), ["s1", "local_2"])
})

test("conversationTitle never shows a session id", () => {
  assert.equal(conversationTitle("Where is my order", at("00")), "Where is my order")
  assert.equal(conversationTitle("Maya Tremblay · Charger warranty", at("00")), "Charger warranty")
  assert.match(conversationTitle("Session ab12cd34", at("00")), /^Chat on /)
  assert.match(conversationTitle(undefined, undefined), /^Conversation$/)
})
