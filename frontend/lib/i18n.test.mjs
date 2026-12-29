import { test } from "node:test"
import assert from "node:assert/strict"
import { MESSAGES, money, preferredLang, shortDate, weekday } from "./i18n.ts"

test("preferredLang takes the browser's first language that we have", () => {
  assert.equal(preferredLang("fr-CA,fr;q=0.9,en;q=0.8"), "fr")
  assert.equal(preferredLang("de-DE,en;q=0.8,fr;q=0.5"), "en")
  assert.equal(preferredLang("de"), "en")
  assert.equal(preferredLang(null), "en")
})

test("both languages have every sentence", () => {
  const shape = (value) => (value && typeof value === "object"
    ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shape(inner)])) : typeof value)
  assert.deepEqual(shape(MESSAGES.fr), shape(MESSAGES.en))
})

test("amounts and dates follow the language", () => {
  assert.equal(money("en", 449.99), "$449.99")
  assert.match(money("fr", 449.99), /^449,99\s\$$/)
  assert.match(shortDate("fr", "2026-12-29"), /^29 déc/)
  assert.match(shortDate("en", "2026-12-29"), /29/)
  assert.match(weekday("en", 1, new Date("2026-12-29T12:00:00Z")), /^Mon/)
})
