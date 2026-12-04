// Run with: node --test tests/
//
// NewItem.js is a QML JavaScript library (".pragma library"), so it is
// evaluated here the way QML would load it rather than imported as a module.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import vm from "node:vm"

const source = readFileSync(new URL("../NewItem.js", import.meta.url), "utf8")
const lib = {}
vm.runInNewContext(source.replace(/^\.pragma library\s*$/m, ""), lib)

test("n makes a new item of the tab you are on", () => {
  assert.equal(lib.kindForTab("notes"), "notes")
  assert.equal(lib.kindForTab("tasks"), "tasks")
  assert.equal(lib.kindForTab("habits"), "habits")
  assert.equal(lib.kindForTab("goals"), "goals")
})

test("n on Today makes a new task", () => {
  assert.equal(lib.kindForTab("today"), "tasks")
})

test("an unknown tab falls back to a new note, what n always did", () => {
  assert.equal(lib.kindForTab(""), "notes")
  assert.equal(lib.kindForTab(undefined), "notes")
  assert.equal(lib.kindForTab("bogus"), "notes")
})

test("the button names what n will make", () => {
  assert.equal(lib.buttonLabel("today"), "New task (n)")
  assert.equal(lib.buttonLabel("tasks"), "New task (n)")
  assert.equal(lib.buttonLabel("notes"), "New note (n)")
  assert.equal(lib.buttonLabel("habits"), "New habit (n)")
  assert.equal(lib.buttonLabel("goals"), "New goal (n)")
})

test("a request is taken once per full screen copy, then never again", () => {
  // Nothing asked for yet.
  assert.equal(lib.pendingKind("", 0, 0), "")
  // A new request this copy has not handled.
  assert.equal(lib.pendingKind("tasks", 1, 0), "tasks")
  // Already handled by this copy: a later redraw must not reopen the form.
  assert.equal(lib.pendingKind("tasks", 1, 1), "")
  // The next request is taken again.
  assert.equal(lib.pendingKind("habits", 2, 1), "habits")
})

test("a request for a kind with no form is ignored", () => {
  assert.equal(lib.pendingKind("notes", 3, 2), "")
  assert.equal(lib.pendingKind("bogus", 3, 2), "")
})
