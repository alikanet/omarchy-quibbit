.pragma library

// Tab order and number keys, for the bar popup and the full screen view.
//
// The popup numbers its tabs from 0, Today first, so the four tabs both views
// share carry the same number in each: 1 Tasks, 2 Notes, 3 Habits, 4 Goals.
// (Upstream numbered the popup from 1, Today included, and ordered full screen
// Notes first, so no tab had the same number in both.)

var popupTabs = ["today", "tasks", "notes", "habits", "goals"]   // keys 0-4
var workspaceTabs = ["tasks", "notes", "habits", "goals"]        // keys 1-4

// The popup tab a typed key selects, or "".
function popupTabForKey(text) {
  var k = String(text === undefined || text === null ? "" : text)
  if (!/^[0-4]$/.test(k)) return ""
  return popupTabs[Number(k)]
}

// Number keys in the full screen view. 1-4 switch tabs on every tab. On Tasks,
// Ctrl+1-4 sets the highlighted task's priority; elsewhere Ctrl+1-4 switches
// tabs too. (Upstream had it the other way round on Tasks, where 1-4 set the
// priority and only Ctrl+1-4 switched, so the tab keys seemed dead there.)
//
// `digit` is the number pressed (1-4), `ctrl` whether Ctrl was held, `tab` the
// tab on screen. Gives { tab } to switch to, { priority } to set, or null.
function digitAction(digit, ctrl, tab) {
  if (!(digit >= 1 && digit <= workspaceTabs.length) || digit !== Math.floor(digit)) return null
  if (ctrl && tab === "tasks") return { priority: digit }
  return { tab: workspaceTabs[digit - 1] }
}
