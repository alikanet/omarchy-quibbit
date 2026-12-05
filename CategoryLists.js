.pragma library

// The names a category dropdown offers: the saved list, then any value the
// item already has that the list no longer holds (the list was edited after
// the item was made), so opening the editor and saving never loses it.
// "current" is one string or an array of strings.
function optionsWith(list, current) {
  var out = Array.isArray(list) ? list.slice() : []
  var extra = Array.isArray(current) ? current : [current]
  for (var i = 0; i < extra.length; i++) {
    var v = extra[i]
    if (v === undefined || v === null) continue
    v = String(v)
    if (v.trim() === "" || out.indexOf(v) >= 0) continue
    out.push(v)
  }
  return out
}

// ---- Categories screen (full screen, key c) ----

// The three lists, in the order the screen shows them.
var sections = ["notes", "tasks", "goals"]
var nameMax = 40

// The list Tab (dir 1) or Shift+Tab (dir -1) goes to, wrapping round.
function nextSection(section, dir) {
  var i = sections.indexOf(section)
  if (i < 0) return sections[0]
  return sections[(i + dir + sections.length) % sections.length]
}

// A row index kept inside a list of `length` names.
function clampIndex(index, length) {
  if (!(length > 0)) return 0
  return Math.max(0, Math.min(length - 1, Math.floor(Number(index) || 0)))
}

// The list with `name` taken out and put back at `index`, the way
// `categories move` does it, so the screen can show the new order at once.
function moved(list, name, index) {
  var out = Array.isArray(list) ? list.slice() : []
  var from = out.indexOf(name)
  if (from < 0) return out
  out.splice(from, 1)
  out.splice(Math.max(0, Math.min(Math.floor(Number(index) || 0), out.length)), 0, name)
  return out
}

// "1 note", "3 tasks", "0 goals".
function countText(n, section) {
  var count = Math.max(0, Math.floor(Number(n) || 0))
  var word = section === "tasks" ? "task" : section === "goals" ? "goal" : "note"
  return count + " " + word + (count === 1 ? "" : "s")
}

// Why a typed name cannot be saved, in the bridge's own words, or "" when it
// can. `renaming` is the name being replaced, skipped by the same-name check
// so a rename may change only its case (work to Work).
// Keep these rules and messages the same as validate_category_name in
// bin/quibbit-bridge.
function nameProblem(list, name, renaming) {
  var s = String(name === undefined || name === null ? "" : name).trim()
  if (s === "") return "The name cannot be empty."
  if (s.length > nameMax) return "The name can be at most " + nameMax + " characters."
  if (s.indexOf(",") >= 0) return "The name cannot contain a comma."
  // The task editor reads its categories back without a leading # (parseCats).
  if (s.charAt(0) === "#") return "The name cannot start with #."
  var skip = renaming === undefined || renaming === null ? null : String(renaming).toLowerCase()
  var names = Array.isArray(list) ? list : []
  for (var i = 0; i < names.length; i++) {
    var low = String(names[i]).toLowerCase()
    if (low !== skip && low === s.toLowerCase()) return "There is already a category called " + names[i] + "."
  }
  return ""
}

// The notes filter after a notes name changes: it follows a rename of its
// name, and goes back to All ("") when its name is removed (newName "").
// Names match exactly, as the notes list filter does.
function filterAfterChange(filter, oldName, newName) {
  var f = String(filter === undefined || filter === null ? "" : filter)
  if (f === "" || f !== String(oldName)) return f
  return String(newName === undefined || newName === null ? "" : newName)
}
