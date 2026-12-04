.pragma library

// What "n" in the bar popup makes: a new item of the tab you are on. Today
// lists tasks and habits, and its quick-add box already makes tasks, so it
// makes a task. Anything unrecognised makes a note, which is what "n" did
// before it followed the tab.

var nouns = { notes: "note", tasks: "task", habits: "habit", goals: "goal" }

function kindForTab(tab) {
  var t = String(tab || "").toLowerCase()
  if (t === "today") return "tasks"
  return nouns.hasOwnProperty(t) ? t : "notes"
}

function buttonLabel(tab) {
  return "New " + nouns[kindForTab(tab)] + " (n)"
}

// The full screen view opens a task, habit or goal form for a request the
// popup made (a note has its own page instead). Each monitor's copy of the
// widget has its own full screen view and only one is shown, but which one can
// change (WorkspaceViews.js), so the request is never cleared by whoever sees
// it first: each view takes each numbered request once, and a redraw of the
// same view does not reopen it.
function pendingKind(kind, serial, handledSerial) {
  if (serial === handledSerial) return ""
  var k = String(kind || "")
  return k === "tasks" || k === "habits" || k === "goals" ? k : ""
}
