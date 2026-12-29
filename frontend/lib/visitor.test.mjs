import { test } from "node:test"
import assert from "node:assert/strict"
import { isPublicRoute, isVisitorId } from "./visitor.ts"

test("a visitor reaches what the site uses", () => {
  for (const [method, path] of [
    ["GET", "/orders"], ["GET", "/orders/48213"], ["GET", "/history/customer"], ["GET", "/tickets/TICKET-003A91C0/summary"],
    ["GET", "/analytics/daily"], ["POST", "/chat"], ["POST", "/tickets/TICKET-003A91C0/message"], ["PUT", "/tickets/TICKET-003A91C0/status"],
    ["GET", "/refunds"], ["PUT", "/refunds/REFUND-47688/status"], ["POST", "/tickets/TICKET-003A91C0/draft"], ["POST", "/ratings"],
    ["GET", "/analytics/insights"], ["GET", `/attachments/${"a".repeat(32)}`],
  ]) assert.equal(isPublicRoute(method, path), true, `${method} ${path}`)
})

test("a visitor reaches nothing else", () => {
  for (const [method, path] of [
    ["GET", "/docs"], ["GET", "/openapi.json"], ["GET", "/customers"], ["GET", "/sessions/all/active"], ["POST", "/metrics/reset"],
    ["DELETE", "/orders/48213"], ["PUT", "/orders/48213"], ["POST", "/documents/analyze"], ["POST", "/speech/transcribe"],
    ["POST", "/feedback"], ["GET", "/orders/../customers"], ["GET", "/orders/48213/x"], ["GET", "/attachments/x"], ["DELETE", "/refunds/REFUND-47688"],
  ]) assert.equal(isPublicRoute(method, path), false, `${method} ${path}`)
})

test("only a UUID is a visitor", () => {
  assert.equal(isVisitorId("3f2b8f0e-6f0d-4c56-9a35-0a6f3c0f1d2e"), true)
  for (const value of [undefined, "", "seed", "legacy"]) assert.equal(isVisitorId(value), false)
})
