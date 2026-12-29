import { test } from "node:test"
import assert from "node:assert/strict"
import { age, isRefusal, namesFromSessions, countBy, queueFor, withStatuses } from "./inbox.ts"

const ticket = (id, status, priority, created_at) => ({ ticket_id: id, status, priority, created_at, issue: "x" })

test("queueFor puts the most urgent, then newest, open tickets first", () => {
  const list = [
    ticket("a", "open", "normal", "2026-12-29T09:00:00"),
    ticket("b", "resolved", "urgent", "2026-12-29T09:00:00"),
    ticket("c", "in_progress", "urgent", "2026-12-28T09:00:00"),
    ticket("d", "open", "urgent", "2026-12-29T08:00:00"),
  ]
  assert.deepEqual(queueFor(list, "open").map((t) => t.ticket_id), ["d", "c", "a"])
  assert.deepEqual(queueFor(list, "resolved").map((t) => t.ticket_id), ["b"])
  assert.equal(list[0].ticket_id, "a")
})

test("age treats server times as UTC", () => {
  const now = Date.parse("2026-12-29T09:00:00Z")
  assert.equal(age("2026-12-29T08:56:00", now), "4 min")
  assert.equal(age("2026-12-29T04:00:00", now), "5 h")
  assert.equal(age("2026-12-27T09:00:00", now), "2 d")
  assert.equal(age("2026-12-29T09:00:30", now), "now")
})

test("isRefusal is true only when the server refuses the change", () => {
  assert.equal(isRefusal(new Error('API error (401): {"detail":"x"}')), true)
  assert.equal(isRefusal(new Error("API error (403): x")), true)
  assert.equal(isRefusal(new Error("API error (500): x")), false)
  assert.equal(isRefusal(new Error("Network error")), false)
})

test("withStatuses overlays a visitor's changes without touching the server data", () => {
  const list = [ticket("a", "open", "high", "2026-12-29T09:00:00")]
  assert.equal(withStatuses(list, { a: "resolved" })[0].status, "resolved")
  assert.equal(withStatuses(list, {})[0].status, "open")
  assert.equal(list[0].status, "open")
})

test("namesFromSessions reads the name in front of the session title", () => {
  assert.deepEqual(namesFromSessions([
    { customer_id: "cust_004", name: "Liam Gagnon · Monitor still not here" },
    { customer_id: "guest", name: "New chat" },
    { name: "Nobody · x" },
  ]), { cust_004: "Liam Gagnon" })
})

test("countBy counts values, largest first", () => {
  assert.deepEqual(countBy(["high", "urgent", "high"]), [["high", 2], ["urgent", 1]])
})
