# Category lists you can edit (design)

Date: 2026-12-04. Fork: alikanet/omarchy-quibbit.

## Why

Notes and goals pick a category from a fixed list written into the code
(`QuibbitStore.qml` `noteCategories`, `goalCategories`), and the only way to
change a list is to edit the code. Tasks have no list at all: categories are
typed by hand, comma-separated, so the same category gets spelled two ways.
The user wants every category chosen from a list, the lists edited from inside
Quibbit, and a dropdown instead of buttons that cycle or sit in a row.

The split is inherited from the I Can phone app's data model, not a choice
made for the desktop. The phone app is not used (no Android phone), so its
model is no reason to keep it.

## Goals

- Notes, tasks and goals each choose categories from their **own** list.
  (Decided: one list per type, not one shared list.)
- The three lists are edited inside Quibbit: add, rename, remove, reorder.
- Category controls in the editors are dropdowns.
- Lists are saved on disk and survive reloads and restarts.

## Non-goals

- Habits: they have no category and get none.
- A shared list across types.
- Syncing the lists to the phone app.

## Anti-goals (a failure even if it works)

- Any existing item losing or changing its category without the user renaming it.
- A list that resets on reload (the old phone card Hide button did this).
- Typing a category by hand anywhere in the editors.

## Approaches

1. **Lists in the bridge's config, edited through new bridge commands (chosen).**
   `~/.config/quibbit-bridge/config.json` already holds Quibbit's settings and
   survives reloads. A rename can update the list and every item using the old
   name in one step under the store lock, the same way every other edit works.
2. Lists in the widget's settings in `~/.config/omarchy/shell.json`. Omarchy's
   own settings screen could edit them, but a rename across items would still
   need the bridge, as a second step that can fail separately, and shell.json
   belongs to Omarchy.
3. Lists kept in QML (today). Not editable in the app and lost on reload.

## Design (user's defaults)

### Storage and bridge

- `config.json` gets `"categories": {"notes": [...], "tasks": [...], "goals": [...]}`.
- First read with no `categories` key seeds and saves it:
  - notes: General, Work, Personal, Ideas, Study, Finance (today's list)
  - goals: Personal, Career, Fitness, Learning, Finance, Health (today's list)
  - tasks: Main tasks, then every category existing tasks use, in first-seen order
    (today: Ama tasks).
- New commands, JSON out like the others:
  - `categories list` gives `{ok, notes, tasks, goals}`.
  - `categories add <type> <name>` appends.
  - `categories rename <type> <old> <new>` renames in the list **and** in every
    item of that type using `<old>` (a task's categories list, a note's or goal's
    category). A task that already had `<new>` keeps one copy. Bumps the rev if
    any item changed.
  - `categories remove <type> <name>` removes from the list only; items keep it.
  - `categories move <type> <name> <index>` reorders.
- Names: trimmed, 1 to 40 characters, no commas (task categories travel
  comma-joined), unique per list ignoring case. A list keeps at least one name.
  Bad input gives `{ok: false, error}` and changes nothing.

### Store (QuibbitStore.qml)

- `categoryLists` loaded with `categories list` in `refreshAll()` and after every
  category edit. `noteCategories`, `goalCategories` and a new `taskCategories`
  read from it, with today's lists as the fallback until the first read.
- `addCategory`, `renameCategory`, `removeCategory`, `moveCategory` queue the
  bridge commands, then refresh the lists and the affected items.
- Quick add (`t`) gives a new task the first task category.

### Editors (full screen)

- Note: the "Cat: X" cycle button becomes a `Dropdown` over the notes list.
- Goal: the row of category buttons becomes a `Dropdown` over the goals list.
- Task: the typed Categories field becomes a `MultiSelect` over the tasks list
  (a task can still have several). Saved the same way as today.
- An item whose category is no longer in its list still shows that category as
  an option, so opening and saving it does not drop it.
- Notes filter row: built from the notes list (plus All) instead of its own
  shorter hard-coded copy, and wraps when it is long.

### Categories screen (full screen)

- `c` opens it from any tab; a Categories button in the full screen header does
  the same. `Esc` goes back to where you were.
- Three sections: Notes, Tasks, Goals. Same keyboard style as the rest of
  Quibbit: `↑ ↓`/`j k` move, `Tab` next section, `n` add, `Enter`/`e` rename,
  `d` then `y` remove, `Shift+↑ ↓` reorder. Everything also works by mouse.
- Rename warns how many items it will change before it does.
- The `?` key list and the guide list the new keys.

## Risks for the builder

- Keyboard: full screen has a global key handler. While a dropdown's list is
  open, `Esc` must close the list, not the editor, and arrow keys must move in
  the list. Check this by hand; it is the most likely thing to go wrong.
- The popup rows (RowLabels.js) already show task and note categories; nothing
  to change there.

## Left to the builder

- Exact layout and spacing of the Categories screen, following the existing
  full screen look.
- Whether reorder is `Shift+↑ ↓` or `K`/`J` if Shift clashes with something.

## Checks

- Python tests for the bridge commands (seeding, add, rename updates items,
  remove keeps items, move, bad names), in the style of
  `tests/test_bridge_and_sync.py`.
- Node tests for any pure JS helpers.
- On screen after merge: edit each list, rename a used task category and see
  the task follow, pick categories with the dropdowns.
