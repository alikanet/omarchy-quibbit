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

// ---- Categories screen helpers ----

test("Tab goes Notes, Tasks, Goals and wraps; Shift+Tab goes back", () => {
  assert.equal(lib.nextSection("notes", 1), "tasks")
  assert.equal(lib.nextSection("tasks", 1), "goals")
  assert.equal(lib.nextSection("goals", 1), "notes")
  assert.equal(lib.nextSection("notes", -1), "goals")
  assert.equal(lib.nextSection("goals", -1), "tasks")
})

test("an unknown section starts at Notes", () => {
  assert.equal(lib.nextSection("habits", 1), "notes")
})

test("the row index stays inside the list", () => {
  assert.equal(lib.clampIndex(-1, 3), 0)
  assert.equal(lib.clampIndex(1, 3), 1)
  assert.equal(lib.clampIndex(5, 3), 2)
  assert.equal(lib.clampIndex(2, 0), 0)
})

test("moving a name works the way categories move does", () => {
  assert.deepEqual(Array.from(lib.moved(["A", "B", "C"], "A", 1)), ["B", "A", "C"])
  assert.deepEqual(Array.from(lib.moved(["A", "B", "C"], "C", 0)), ["C", "A", "B"])
  assert.deepEqual(Array.from(lib.moved(["A", "B", "C"], "A", 9)), ["B", "C", "A"])
})

test("moving a name not in the list changes nothing", () => {
  const list = ["A", "B"]
  assert.deepEqual(Array.from(lib.moved(list, "X", 0)), ["A", "B"])
  assert.deepEqual(list, ["A", "B"])
})

test("usage counts read as words", () => {
  assert.equal(lib.countText(1, "notes"), "1 note")
  assert.equal(lib.countText(3, "tasks"), "3 tasks")
  assert.equal(lib.countText(0, "goals"), "0 goals")
  assert.equal(lib.countText(undefined, "tasks"), "0 tasks")
})

test("a good new name has no problem", () => {
  assert.equal(lib.nameProblem(["Work"], "  Home  ", null), "")
})

test("bad names get the bridge's own messages", () => {
  assert.equal(lib.nameProblem(["Work"], "   ", null), "The name cannot be empty.")
  assert.equal(lib.nameProblem(["Work"], "x".repeat(41), null), "The name can be at most 40 characters.")
  assert.equal(lib.nameProblem(["Work"], "a,b", null), "The name cannot contain a comma.")
  assert.equal(lib.nameProblem(["Work"], "work", null), "There is already a category called Work.")
})

test("a rename may change only the case of its own name", () => {
  assert.equal(lib.nameProblem(["work", "Ideas"], "Work", "work"), "")
  assert.equal(lib.nameProblem(["work", "Ideas"], "ideas", "work"), "There is already a category called Ideas.")
})

test("a leading # is refused, as the bridge does", () => {
  assert.equal(lib.nameProblem(["Work"], "#home", null), "The name cannot start with #.")
  assert.equal(lib.nameProblem(["Work"], "  #home", null), "The name cannot start with #.")
  assert.equal(lib.nameProblem(["Work"], "home#1", null), "")
})

// ---- Notes filter after a list edit ----

test("the notes filter follows a rename of its name", () => {
  assert.equal(lib.filterAfterChange("Work", "Work", "Job"), "Job")
  assert.equal(lib.filterAfterChange("Ideas", "Work", "Job"), "Ideas")
  assert.equal(lib.filterAfterChange("", "Work", "Job"), "")
})

test("the notes filter clears when its name is removed", () => {
  assert.equal(lib.filterAfterChange("Work", "Work", ""), "")
  assert.equal(lib.filterAfterChange("Ideas", "Work", ""), "Ideas")
})

test("the notes filter matches names exactly, as the notes list does", () => {
  assert.equal(lib.filterAfterChange("work", "Work", "Job"), "work")
})
