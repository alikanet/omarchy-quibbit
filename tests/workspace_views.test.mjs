// Run with: node --test tests/
//
// WorkspaceViews.js is a QML JavaScript library (".pragma library"), so it is
// evaluated here the way QML would load it rather than imported as a module.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import vm from "node:vm"

const source = readFileSync(new URL("../WorkspaceViews.js", import.meta.url), "utf8")
const lib = {}
vm.runInNewContext(source.replace(/^\.pragma library\s*$/m, ""), lib)

const laptop = { name: "laptop view" }
const external = { name: "external view" }

test("only the first view to register is shown", () => {
  let views = []
  views = lib.add(views, laptop)
  views = lib.add(views, external)
  assert.equal(lib.owner(views), laptop)
})

test("registering returns a new list, so QML sees the change", () => {
  const views = [laptop]
  const next = lib.add(views, external)
  assert.notEqual(next, views)
  assert.deepEqual(views, [laptop])
})

test("a view registers once", () => {
  let views = lib.add(lib.add([], laptop), laptop)
  assert.equal(views.length, 1)
})

test("when the shown view goes away, the next one takes over", () => {
  let views = lib.add(lib.add([], laptop), external)
  views = lib.remove(views, laptop)
  assert.equal(lib.owner(views), external)
})

test("removing returns a new list and leaves the others in order", () => {
  const views = [laptop, external]
  const next = lib.remove(views, external)
  assert.notEqual(next, views)
  assert.deepEqual(next, [laptop])
})

test("no views, or only gone ones, means nothing to show", () => {
  assert.equal(lib.owner([]), null)
  assert.equal(lib.owner(null), null)
  assert.equal(lib.owner([null, undefined]), null)
})
