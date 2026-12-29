import { test } from "node:test"
import assert from "node:assert/strict"
import { age, countBy, queueFor } from "./inbox.ts"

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
  const units = { now: "now", minutes: "min", hours: "h", days: "d" }
  assert.equal(age("2026-12-29T08:56:00", now, units), "4 min")
  assert.equal(age("2026-12-29T04:00:00", now, units), "5 h")
  assert.equal(age("2026-12-27T09:00:00", now, units), "2 d")
  assert.equal(age("2026-12-29T09:00:30", now, units), "now")
})

test("countBy counts values, largest first", () => {
  assert.deepEqual(countBy(["high", "urgent", "high"]), [["high", 2], ["urgent", 1]])
})
