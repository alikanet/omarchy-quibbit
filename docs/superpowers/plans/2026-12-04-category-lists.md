# Category Lists Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Notes, tasks and goals each pick categories from their own list, saved on disk, edited in a new Categories screen, chosen with dropdowns.

**Architecture:** The lists live in `~/.config/quibbit-bridge/config.json` under `categories`, read and changed only through new `quibbit-bridge categories ...` commands (a rename also updates every item using the old name, under the store lock). `QuibbitStore.qml` loads them with the other data and queues edits; the full screen editors swap their category controls for Omarchy's `Dropdown` / `MultiSelect`; a new Categories screen in full screen edits the lists.

**Tech Stack:** Python 3 (bridge, `unittest`), QML / Quickshell (Omarchy `qs.Ui` kit), QML JS libraries tested with `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-04-category-lists-design.md`

## Global Constraints

- Category types on the CLI and in JSON: `notes`, `tasks`, `goals`. Habits get nothing.
- Config key: `"categories": {"notes": [...], "tasks": [...], "goals": [...]}` in the bridge config.
- Seed lists, exact and in order: notes `General, Work, Personal, Ideas, Study, Finance`; goals `Personal, Career, Fitness, Learning, Finance, Health`; tasks `Main tasks` then every category existing tasks use, first-seen order.
- Names: trimmed, 1 to 40 characters, no commas, unique per list ignoring case; a list keeps at least one name.
- Bad input: `{"ok": false, "error": "<one sentence>"}`, exit 0, nothing changed (matches the other commands).
- Remove takes a name off the list only; items keep it. Rename changes the list and every item of that type with exactly the old name.
- No em dashes in any user-facing text (UI strings, guide, errors). Plain words, no jargon.
- Run JS tests: `node --test tests/`. Run Python tests: `python3 -m unittest discover -s tests -p 'test_*.py'`. Validate: `omarchy plugin validate "$PWD"`.

## Review Focus

1. Renaming to the same name in a different case (`work` to `Work`) is allowed: the uniqueness check must skip the name being renamed. Test in Task 2.
2. Renaming a task category to one the task already has leaves one copy, in the old one's position. Test in Task 2.
3. A hand-edited config whose `categories` is not an object, or has a type missing, empty or holding non-strings, is repaired for that type, never a crash. Test in Task 1.
4. An item whose category was removed from its list still shows it in the editor and keeps it on save. Test in Task 3 (`optionsWith`), checked on screen in Task 4.
5. `Esc` while a dropdown's list is open closes only the list; the editor and its typing stay. Checked on screen in Task 4.

---

### Task 1: Bridge, seeded lists and `categories list`

**Files:**
- Modify: `bin/quibbit-bridge` (constants near `DEFAULT_CONFIG`; functions near `normalize_categories`; parser in `build_parser`)
- Test: `tests/test_categories.py` (new; copy `BridgeTest.setUp`, `tearDown`, `run_cli` from `tests/test_bridge_and_sync.py`, including its `BRIDGE_PATH`)

**Interfaces:**
- Produces: `CATEGORY_TYPES = ("notes", "tasks", "goals")`; `load_category_lists(cfg) -> dict[str, list[str]]` (repairs and saves cfg when it changed anything); `category_usage() -> dict[str, dict[str, int]]`; CLI `categories list` returning `{"ok": true, "notes": [...], "tasks": [...], "goals": [...], "usage": {"notes": {name: count}, "tasks": {...}, "goals": {...}}}`.

- [ ] **Step 1: Write the failing tests** in `tests/test_categories.py`:
  - `test_first_list_seeds_defaults_and_saves`: empty data; `categories list` gives the seed notes and goals lists exactly and tasks `["Main tasks"]`; `config.json` now has `categories`.
  - `test_task_seed_adds_categories_in_use`: `tasks add A --cat "Ama tasks"` and `tasks add B --cat Work --cat "Ama tasks"` (`--cat` repeats), then `categories list`: tasks is `["Main tasks", "Ama tasks", "Work"]`.
  - `test_saved_lists_are_kept`: write `categories` into config by hand, `list` returns it unchanged.
  - `test_broken_config_is_repaired_per_type`: `categories` = `{"notes": "x", "tasks": [], "goals": ["Big", 3, ""]}`; list gives seed notes, seed tasks, goals `["Big"]`; no error.
  - `test_usage_counts`: two notes in Work, one in General, one task in `Ama tasks`; `usage` matches.
- [ ] **Step 2: Run** `python3 -m unittest tests.test_categories -v`. Expected: all fail (`invalid choice: 'categories'`).
- [ ] **Step 3: Implement** `load_category_lists`, `category_usage` and `categories_list(a, cfg)`; register `categories` with a `list` subcommand like the `goals` group. Notes default to `General`, goals to `Personal`, tasks use `categories` (fall back to `category`).
- [ ] **Step 4: Run** the same command. Expected: 5 pass. Then the full Python suite: no new failures.
- [ ] **Step 5: Commit** `feat(bridge): category lists saved in config, categories list`.

### Task 2: Bridge, add, rename, remove, move

**Files:**
- Modify: `bin/quibbit-bridge`
- Test: `tests/test_categories.py`

**Interfaces:**
- Consumes: `load_category_lists`, `CATEGORY_TYPES` (Task 1).
- Produces: CLI `categories add <type> <name>`, `categories rename <type> <old> <new>`, `categories remove <type> <name>`, `categories move <type> <name> <index>`; each returns the same shape as `list` plus `"changed": <items changed>` on rename. `validate_category_name(lists, type, name, renaming=None) -> str` returns the cleaned name or raises `ValueError` with the message the user sees.

- [ ] **Step 1: Write the failing tests:**
  - `test_add_appends_and_saves`; `test_add_refuses_duplicate_ignoring_case` (`work` into notes); `test_add_refuses_comma_blank_and_too_long` (41 characters).
  - `test_rename_updates_list_and_items`: note in Work renamed to Job; the note reads `Job`; `changed` is 1; meta `rev` went up.
  - `test_rename_case_only_is_allowed` (`Work` to `work`).
  - `test_rename_task_category_dedupes`: task with `["Ama tasks", "Work"]`, rename `Ama tasks` to `Work`: task is `["Work"]` and `category` is `Work`.
  - `test_rename_to_existing_other_name_is_refused` (notes `Work` to `Ideas`).
  - `test_remove_keeps_items`: remove Work; note still `Work`; list has no Work.
  - `test_remove_last_name_is_refused`.
  - `test_move_reorders_and_clamps`: move to 0 puts it first; to 99 puts it last.
  - `test_unknown_name_is_an_error` for rename, remove and move.
- [ ] **Step 2: Run** `python3 -m unittest tests.test_categories -v`. Expected: the new tests fail.
- [ ] **Step 3: Implement** `validate_category_name` and the four commands. Do the whole change inside `with store_lock():`; save config with `save_config`; on rename, save each changed item kind with its `save_*`, set `updatedAt`, then `bump_rev("categories.rename")` and `notify_daemon_udp(cfg)` only if items changed. Refusals return `{"ok": False, "error": ...}` without saving.
- [ ] **Step 4: Run** the categories tests (all pass) and the full Python suite (no new failures).
- [ ] **Step 5: Commit** `feat(bridge): add, rename, remove and move categories`.

### Task 3: Store and option helper

**Files:**
- Create: `CategoryLists.js` (`.pragma library`)
- Test: `tests/category_lists.test.mjs` (same vm loading as `tests/new_item.test.mjs`)
- Modify: `QuibbitStore.qml` (lists near `goalCategories`; refresh in `refreshAll`; a `categoriesProc` like `goalsProc`; `addTask`)

**Interfaces:**
- Consumes: CLI from Tasks 1 and 2.
- Produces (JS): `optionsWith(list, current) -> string[]`: the list, then each value of `current` (a string or an array) that is non-blank and not in the list, in order.
- Produces (store): `property var categoryLists` (`{notes, tasks, goals}`); `property var categoryUsage`; `noteCategories`, `goalCategories`, `taskCategories` read from `categoryLists`, falling back to today's lists (tasks: `["Main tasks"]`); `refreshCategories()`; `addCategory(type, name)`, `renameCategory(type, oldName, newName)`, `removeCategory(type, name)`, `moveCategory(type, name, index)`, each queued with `enqueue(..., "categoriesAndItems")`; `_finishMutation` handles refresh kind `"categoriesAndItems"` by `refreshCategories()` plus the tasks/goals group refresh plus `refreshNotes()`.

- [ ] **Step 1: Write the failing tests**: `optionsWith(["A","B"], "B")` is `["A","B"]`; `optionsWith(["A"], "Old")` is `["A","Old"]`; `optionsWith(["A"], ["A","X","", "X"])` is `["A","X"]`; `optionsWith(null, undefined)` is `[]`.
- [ ] **Step 2: Run** `node --test tests/`. Expected: the new file fails (no `CategoryLists.js`).
- [ ] **Step 3: Implement** `optionsWith` and the store additions above; `refreshAll()` also calls `refreshCategories()`. Quick add: when `fields.categoriesText` is empty, `addTask` passes the first `taskCategories` entry.
- [ ] **Step 4: Run** `node --test tests/` (all pass) and `omarchy plugin validate "$PWD"` (exit 0).
- [ ] **Step 5: Commit** `feat: load category lists in the store`.

### Task 4: Dropdowns in the editors

**Files:**
- Modify: `QuibbitWorkspace.qml` (note editor "Cat:" button near `noteDraftCategory` cycling; goal editor category `Flow` near `gdCategory`; task editor `tdCatsField`; notes filter `Repeater` with `model: ["", "General", ...]`; `anyInputFocused`)

**Interfaces:**
- Consumes: `noteCategories`, `taskCategories`, `goalCategories` (Task 3); `CategoryLists.optionsWith`; Omarchy `Dropdown { options; value; signal changed(string value) }` and `MultiSelect { options; values; signal changed(var values) }` from `qs.Ui`.

- [ ] **Step 1:** Note editor: `Dropdown` with `options: CategoryLists.optionsWith(QuibbitStore.noteCategories, ws.noteDraftCategory)`, `value: ws.noteDraftCategory`, `onChanged: ws.noteDraftCategory = value`.
- [ ] **Step 2:** Goal editor: the same over `goalCategories` and `ws.gdCategory`.
- [ ] **Step 3:** Task editor: `MultiSelect` over `CategoryLists.optionsWith(QuibbitStore.taskCategories, QuibbitStore.parseCats(ws.tdCats))`, `values` from `parseCats(ws.tdCats)`, `onChanged: ws.tdCats = values.join(", ")`. Remove `tdCatsField` and its use in `anyInputFocused` and `openTaskEditor`. A new task starts with the first task category.
- [ ] **Step 4:** Notes filter: `model: [""].concat(QuibbitStore.noteCategories)`, the `Row` becomes a `Flow` so a long list wraps.
- [ ] **Step 5: Verify** `node --test tests/`, the Python suite and `omarchy plugin validate "$PWD"` all pass. The on-screen checks (Review Focus 4 and 5, each dropdown saves) wait for the merge, per the user's one-merge preference.
- [ ] **Step 6: Commit** `feat: pick categories from dropdowns`.

### Task 5: Categories screen

**Files:**
- Modify: `QuibbitWorkspace.qml` (state, key routing in `wsCatcher` `Keys.onPressed`, `handleEscape`, `anyInputFocused`, a header button, the screen itself), `ShortcutSheet.qml`, `docs/GUIDE.md`

**Interfaces:**
- Consumes: store functions and `categoryUsage` (Task 3).
- Produces: `ws.categoriesOpen` (bool), `ws.catSection` (`"notes" | "tasks" | "goals"`), `ws.catIndex` (int), `ws.catEditMode` (`"" | "add" | "rename"`), `ws.catArmedDelete` (bool); `openCategories()`, `closeCategories()`, `handleCategoriesKey(event) -> bool`.

- [ ] **Step 1:** State and opening: `c` (only when no editor, note page, prompt or input is active) and a "Categories (c)" header button call `openCategories()`. Key routing: right after the `confirmKind` block in `wsCatcher`, `if (ws.categoriesOpen) { if (ws.handleCategoriesKey(event)) event.accepted = true; return }`. `handleEscape` closes the edit field first, then the screen.
- [ ] **Step 2:** Screen: three sections (Notes, Tasks, Goals), each its list in order with a usage count beside each name ("3 notes"), the selected row highlighted, a single-line field shown for add or rename (included in `anyInputFocused`; `Enter` commits, `Esc` cancels), and a status line for errors (`QuibbitStore.actionError`) and the rename notice: "Renaming changes N tasks" shown in the field before `Enter`.
- [ ] **Step 3:** Keys: `↑ ↓`/`j k` move, `Tab`/`Shift+Tab` section, `n` add, `Enter`/`e` rename, `d` then `y` remove (any other key disarms), `Shift+↑ ↓` move the name, `Esc` back. Every action also has a mouse control.
- [ ] **Step 4:** `ShortcutSheet.qml`: a "Categories" section with those keys and `c` under full screen keys. `docs/GUIDE.md`: a short "Edit your categories" section and the `c` key in the full screen table.
- [ ] **Step 5: Verify** the three suites and the validator pass.
- [ ] **Step 6: Commit** `feat: edit category lists in full screen`.

### Task 6: Whole-branch check

- [ ] **Step 1:** Run all three checks from Global Constraints; all pass.
- [ ] **Step 2:** One review of the whole branch against the spec and the Review Focus list; fix what it finds, commit.
- [ ] **Step 3:** Push the branch. Merge, restart and the on-screen checks happen when the user says "merge".
