.pragma library

// Which full screen view is shown.
//
// The bar builds one copy of the widget per monitor and each copy has its own
// full screen view, all following QuibbitStore.workspaceOpen. Every one of
// them used to open, all on the focused monitor, stacked on top of each other:
// only the top one could be seen or typed into, while the rest kept drawing
// underneath. Now each view registers here and only the first is shown. Where
// it appears does not depend on which copy it belongs to (the view places
// itself on the focused monitor), so the first is as good as any.
//
// add and remove return new lists, so a QML property holding the list reports
// the change and the `shown` bindings follow it.

function add(views, view) {
  var list = Array.isArray(views) ? views.slice() : []
  if (view && list.indexOf(view) === -1) list.push(view)
  return list
}

function remove(views, view) {
  var list = Array.isArray(views) ? views : []
  return list.filter(function(v) { return v !== view })
}

function owner(views) {
  var list = Array.isArray(views) ? views : []
  for (var i = 0; i < list.length; i++) {
    if (list[i]) return list[i]
  }
  return null
}
