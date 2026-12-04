// Run with: node --test tests/
//
// HotkeyRouting.js is a QML JavaScript library (".pragma library"), so it is
// evaluated here the way QML would load it rather than imported as a module.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import vm from "node:vm"

const source = readFileSync(new URL("../HotkeyRouting.js", import.meta.url), "utf8")
const lib = {}
vm.runInNewContext(source.replace(/^\.pragma library\s*$/m, ""), lib)

const copy = (screenName, opened = false) => ({ screenName, opened })

test("a shortcut opens the popup on the focused monitor", () => {
  const laptop = copy("eDP-1")
  const external = copy("DP-1")
  assert.equal(lib.pick([laptop, external], "DP-1"), external)
  assert.equal(lib.pick([laptop, external], "eDP-1"), laptop)
})

test("an open popup takes the shortcut wherever it is, so it closes", () => {
  const laptop = copy("eDP-1", true)
  const external = copy("DP-1")
  assert.equal(lib.pick([laptop, external], "DP-1"), laptop)
})

test("no focused monitor reported yet falls back to the first copy", () => {
  const laptop = copy("eDP-1")
  assert.equal(lib.pick([laptop, copy("DP-1")], ""), laptop)
})

test("a focused monitor with no copy of the widget falls back to the first copy", () => {
  const laptop = copy("eDP-1")
  assert.equal(lib.pick([laptop, copy("DP-1")], "HDMI-A-1"), laptop)
})

test("no copies at all gives nothing", () => {
  assert.equal(lib.pick([], "DP-1"), null)
  assert.equal(lib.pick(null, "DP-1"), null)
  assert.equal(lib.pick([null, undefined], "DP-1"), null)
})
