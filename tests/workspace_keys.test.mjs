// Run with: node --test tests/
//
// WorkspaceKeys.js is a QML JavaScript library (".pragma library"), so it is
// evaluated here the way QML would load it rather than imported as a module.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import vm from "node:vm"

const source = readFileSync(new URL("../WorkspaceKeys.js", import.meta.url), "utf8")
const lib = {}
vm.runInNewContext(source.replace(/^\.pragma library\s*$/m, ""), lib)

const plain = (o) => JSON.parse(JSON.stringify(o))

test("1-4 switch tabs on every tab, Tasks included", () => {
  for (const tab of ["tasks", "notes", "habits", "goals"]) {
    assert.deepEqual(plain(lib.digitAction(1, false, tab)), { tab: "tasks" })
    assert.deepEqual(plain(lib.digitAction(2, false, tab)), { tab: "notes" })
    assert.deepEqual(plain(lib.digitAction(3, false, tab)), { tab: "habits" })
    assert.deepEqual(plain(lib.digitAction(4, false, tab)), { tab: "goals" })
  }
})

test("in the popup 0 is Today and 1-4 are the other tabs", () => {
  assert.equal(lib.popupTabForKey("0"), "today")
  assert.equal(lib.popupTabForKey("1"), "tasks")
  assert.equal(lib.popupTabForKey("2"), "notes")
  assert.equal(lib.popupTabForKey("3"), "habits")
  assert.equal(lib.popupTabForKey("4"), "goals")
})

test("other keys are not popup tab keys", () => {
  for (const k of ["5", "9", "a", "", "10", undefined]) assert.equal(lib.popupTabForKey(k), "")
})

test("a tab has the same number in the popup and in full screen", () => {
  for (const tab of ["tasks", "notes", "habits", "goals"]) {
    const n = lib.popupTabs.indexOf(tab)
    assert.deepEqual(plain(lib.digitAction(n, false, "goals")), { tab })
    assert.equal(lib.workspaceTabs.indexOf(tab) + 1, n)
  }
})

test("Ctrl+1-4 on Tasks sets the priority", () => {
  assert.deepEqual(plain(lib.digitAction(1, true, "tasks")), { priority: 1 })
  assert.deepEqual(plain(lib.digitAction(4, true, "tasks")), { priority: 4 })
})

test("Ctrl+1-4 elsewhere still switches tabs, as it always did", () => {
  assert.deepEqual(plain(lib.digitAction(2, true, "notes")), { tab: "notes" })
  assert.deepEqual(plain(lib.digitAction(1, true, "habits")), { tab: "tasks" })
  assert.deepEqual(plain(lib.digitAction(3, true, "goals")), { tab: "habits" })
})

test("anything but 1-4 is not a number key action", () => {
  assert.equal(lib.digitAction(0, false, "tasks"), null)
  assert.equal(lib.digitAction(5, false, "tasks"), null)
  assert.equal(lib.digitAction(5, true, "tasks"), null)
})
