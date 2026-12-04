// Run with: node --test tests/
//
// RowLabels.js is a QML JavaScript library (".pragma library"), so it is
// evaluated here the way QML would load it rather than imported as a module.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import vm from "node:vm"

const source = readFileSync(new URL("../RowLabels.js", import.meta.url), "utf8")
const lib = {}
vm.runInNewContext(source.replace(/^\.pragma library\s*$/m, ""), lib)

test("a task shows its categories", () => {
  assert.equal(lib.category("task", { categories: ["Ama tasks"] }), "Ama tasks")
  assert.equal(lib.category("task", { categories: ["Ama tasks", "Work"] }), "Ama tasks, Work")
})

test("a task with no list falls back to its single category", () => {
  assert.equal(lib.category("task", { category: "Main tasks" }), "Main tasks")
  assert.equal(lib.category("task", { categories: [], category: "Main tasks" }), "Main tasks")
})

test("blank categories are skipped", () => {
  assert.equal(lib.category("task", { categories: ["", "  ", "Work"] }), "Work")
  assert.equal(lib.category("task", {}), "")
})

test("a note shows its category", () => {
  assert.equal(lib.category("note", { category: "General" }), "General")
})

test("habits, goals and sub-steps show no category", () => {
  assert.equal(lib.category("habit", { category: "Health" }), "")
  assert.equal(lib.category("goal", { categories: ["Big"] }), "")
  assert.equal(lib.category("step", { category: "x" }), "")
})

test("a missing item shows nothing", () => {
  assert.equal(lib.category("task", null), "")
  assert.equal(lib.category("note", undefined), "")
})

test("a note's right column only marks a pin, now that its category has a column", () => {
  assert.equal(lib.noteRight({ isPinned: true, category: "General" }), "󰐃")
  assert.equal(lib.noteRight({ isPinned: false, category: "General" }), "")
})
