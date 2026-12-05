// Run with: node --test tests/
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import vm from "node:vm"

const source = readFileSync(new URL("../CategoryLists.js", import.meta.url), "utf8")
const lib = {}
vm.runInNewContext(source.replace(/^\.pragma library\s*$/m, ""), lib)

test("a current value already in the list adds nothing", () => {
  assert.deepEqual(Array.from(lib.optionsWith(["A", "B"], "B")), ["A", "B"])
})

test("a value no longer in the list is kept at the end", () => {
  assert.deepEqual(Array.from(lib.optionsWith(["A"], "Old")), ["A", "Old"])
})

test("an array of values skips blanks and repeats", () => {
  assert.deepEqual(Array.from(lib.optionsWith(["A"], ["A", "X", "", "X"])), ["A", "X"])
})

test("missing input gives an empty list", () => {
  assert.deepEqual(Array.from(lib.optionsWith(null, undefined)), [])
})
