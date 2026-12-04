.pragma library

// What the bar popup's rows show beside the title.
//
// The middle column showed where an item was made ("PC" or "Phone"), which
// says nothing without the phone app. It shows the category instead: a task's
// categories (the field under its title in the full screen editor) and a
// note's category. Habits and goals have none, so it stays empty for them.

function category(kind, item) {
  if (!item || (kind !== "task" && kind !== "note")) return ""
  var list = kind === "task" && Array.isArray(item.categories) ? item.categories : []
  var names = list.map(function(c) { return String(c || "").trim() })
                  .filter(function(c) { return c !== "" })
  if (names.length === 0) names = [String(item.category || "").trim()].filter(function(c) { return c !== "" })
  return names.join(", ")
}

// A note's right column used to hold its category unless it was pinned. The
// category has its own column now, so the right one only marks a pin.
function noteRight(note) {
  return note && note.isPinned ? "󰐃" : ""
}
