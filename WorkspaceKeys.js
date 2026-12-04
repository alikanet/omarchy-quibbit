.pragma library

// Number keys in the full screen view. 1-4 switch tabs on every tab. On Tasks,
// Ctrl+1-4 sets the highlighted task's priority; elsewhere Ctrl+1-4 switches
// tabs too. (Upstream had it the other way round on Tasks, where 1-4 set the
// priority and only Ctrl+1-4 switched, so the tab keys seemed dead there.)
//
// `digit` is the number pressed (1-4), `ctrl` whether Ctrl was held, `tab` the
// tab on screen. Gives { tab } to switch to, { priority } to set, or null.

var tabsByDigit = { 1: "notes", 2: "tasks", 3: "habits", 4: "goals" }

function digitAction(digit, ctrl, tab) {
  if (!tabsByDigit.hasOwnProperty(digit)) return null
  if (ctrl && tab === "tasks") return { priority: digit }
  return { tab: tabsByDigit[digit] }
}
