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
