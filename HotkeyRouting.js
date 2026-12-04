.pragma library

// Which copy of the bar widget a keyboard shortcut acts on.
//
// The bar builds one copy of this widget per monitor, and each copy registers
// the same IPC target. The shell answers a target with the first handler that
// registered, so without this every shortcut opened the popup under the icon
// on that one monitor, whichever monitor you were working on.
//
// `copies` are the widget copies (each with `opened` and `screenName`). The
// rule is the bar's own one for panel hotkeys (BarModel.pickPanelSlot): an open
// copy first, so pressing the shortcut again closes what is on screen; then the
// copy on the focused monitor; then the first copy, when Hyprland has not
// reported a focused monitor or that monitor shows no copy of the widget.
function pick(copies, focusedScreen) {
  var list = Array.isArray(copies) ? copies.filter(function(c) { return !!c }) : []
  var open = list.filter(function(c) { return c.opened === true })
  var pool = open.length > 0 ? open : list

  var focused = String(focusedScreen || "")
  if (focused) {
    for (var i = 0; i < pool.length; i++) {
      if (pool[i].screenName === focused) return pool[i]
    }
  }
  return pool.length > 0 ? pool[0] : null
}
