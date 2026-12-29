import test from "node:test"
import assert from "node:assert/strict"
import { advance, delayFor, LAST_STEP } from "./flow.ts"

test("advance walks the steps of one scene", () => {
  assert.deepEqual(advance({ scene: 0, step: 0 }, true, 4), { scene: 0, step: 1 })
})

test("advance moves to the next scene after the last step, and wraps", () => {
  assert.deepEqual(advance({ scene: 3, step: LAST_STEP }, true, 4), { scene: 0, step: 0 })
})

test("advance stays on a scene the visitor picked", () => {
  const done = { scene: 2, step: LAST_STEP }
  assert.equal(advance(done, false, 4), done)
})

test("a finished scene is held longer than a step", () => {
  assert.ok(delayFor(LAST_STEP) > delayFor(0))
})
