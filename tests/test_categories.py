#!/usr/bin/env python3
"""Tests for category lists saved in the bridge config."""
from __future__ import annotations

import argparse
import importlib.machinery
import importlib.util
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

BRIDGE_PATH = Path(__file__).resolve().parent.parent / "bin" / "quibbit-bridge"


def load_bridge_module():
    loader = importlib.machinery.SourceFileLoader("quibbit_bridge_categories", str(BRIDGE_PATH))
    spec = importlib.util.spec_from_loader("quibbit_bridge_categories", loader)
    mod = importlib.util.module_from_spec(spec)
    loader.exec_module(mod)
    return mod

SEED_NOTES = ["General", "Work", "Personal", "Ideas", "Study", "Finance"]
SEED_GOALS = ["Personal", "Career", "Fitness", "Learning", "Finance", "Health"]


class CategoriesTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="qb-cat-test-"))
        self.env = {
            **os.environ,
            "XDG_DATA_HOME": str(self.tmp / "data"),
            "XDG_CONFIG_HOME": str(self.tmp / "config"),
        }
        self.config_path = self.tmp / "config" / "quibbit-bridge" / "config.json"

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def run_cli(self, *args: str):
        out = subprocess.check_output(
            [sys.executable, str(BRIDGE_PATH), *args, "--json"],
            env=self.env,
            text=True,
        )
        return json.loads(out)

    def write_categories(self, value):
        self.config_path.parent.mkdir(parents=True, exist_ok=True)
        self.config_path.write_text(json.dumps({"categories": value}))

    def test_first_list_seeds_defaults_and_saves(self):
        res = self.run_cli("categories", "list")
        self.assertTrue(res["ok"])
        self.assertEqual(res["notes"], SEED_NOTES)
        self.assertEqual(res["goals"], SEED_GOALS)
        self.assertEqual(res["tasks"], ["Main tasks"])
        cfg = json.loads(self.config_path.read_text())
        self.assertEqual(
            cfg["categories"],
            {"notes": SEED_NOTES, "tasks": ["Main tasks"], "goals": SEED_GOALS},
        )

    def test_task_seed_adds_categories_in_use(self):
        self.run_cli("tasks", "add", "A", "--cat", "Ama tasks")
        self.run_cli("tasks", "add", "B", "--cat", "Work", "--cat", "Ama tasks")
        res = self.run_cli("categories", "list")
        self.assertEqual(res["tasks"], ["Main tasks", "Ama tasks", "Work"])

    def test_saved_lists_are_kept(self):
        saved = {"notes": ["A", "B"], "tasks": ["X"], "goals": ["G1", "G2"]}
        self.write_categories(saved)
        res = self.run_cli("categories", "list")
        for key in ("notes", "tasks", "goals"):
            self.assertEqual(res[key], saved[key])

    def test_broken_config_is_repaired_per_type(self):
        self.write_categories({"notes": "x", "tasks": [], "goals": ["Big", 3, ""]})
        res = self.run_cli("categories", "list")
        self.assertTrue(res["ok"])
        self.assertEqual(res["notes"], SEED_NOTES)
        self.assertEqual(res["tasks"], ["Main tasks"])
        self.assertEqual(res["goals"], ["Big"])

    def test_categories_not_an_object_is_repaired(self):
        self.write_categories("nope")
        res = self.run_cli("categories", "list")
        self.assertEqual(res["notes"], SEED_NOTES)
        self.assertEqual(res["goals"], SEED_GOALS)

    def test_usage_counts(self):
        self.run_cli("notes", "add", "n1", "--category", "Work")
        self.run_cli("notes", "add", "n2", "--category", "Work")
        self.run_cli("notes", "add", "n3")
        self.run_cli("tasks", "add", "T", "--cat", "Ama tasks")
        res = self.run_cli("categories", "list")
        self.assertEqual(res["usage"]["notes"], {"Work": 2, "General": 1})
        self.assertEqual(res["usage"]["tasks"], {"Ama tasks": 1})
        self.assertEqual(res["usage"]["goals"], {})

    # ---- add / rename / remove / move ----

    def meta_rev(self):
        meta = self.tmp / "data" / "quibbit-bridge" / "meta.json"
        if not meta.exists():
            return 0
        return json.loads(meta.read_text()).get("rev", 0)

    def list_notes(self):
        return self.run_cli("notes", "list")

    def test_add_appends_and_saves(self):
        res = self.run_cli("categories", "add", "notes", "  Health ")
        self.assertTrue(res["ok"])
        self.assertEqual(res["notes"], SEED_NOTES + ["Health"])
        cfg = json.loads(self.config_path.read_text())
        self.assertEqual(cfg["categories"]["notes"], SEED_NOTES + ["Health"])

    def test_add_refuses_duplicate_ignoring_case(self):
        res = self.run_cli("categories", "add", "notes", "work")
        self.assertFalse(res["ok"])
        self.assertIn("error", res)
        self.assertEqual(self.run_cli("categories", "list")["notes"], SEED_NOTES)

    def test_add_refuses_comma_blank_and_too_long(self):
        for bad in ("a,b", "   ", "x" * 41):
            res = self.run_cli("categories", "add", "notes", bad)
            self.assertFalse(res["ok"], bad)
            self.assertIn("error", res)
        self.assertEqual(self.run_cli("categories", "list")["notes"], SEED_NOTES)

    def test_rename_updates_list_and_items(self):
        self.run_cli("notes", "add", "n1", "--category", "Work")
        before = self.meta_rev()
        res = self.run_cli("categories", "rename", "notes", "Work", "Job")
        self.assertTrue(res["ok"])
        self.assertEqual(res["changed"], 1)
        self.assertIn("Job", res["notes"])
        self.assertNotIn("Work", res["notes"])
        self.assertEqual(self.list_notes()[0]["category"], "Job")
        self.assertGreater(self.meta_rev(), before)

    def test_rename_case_only_is_allowed(self):
        res = self.run_cli("categories", "rename", "notes", "Work", "work")
        self.assertTrue(res["ok"])
        self.assertIn("work", res["notes"])
        self.assertNotIn("Work", res["notes"])

    def test_rename_task_category_dedupes(self):
        self.run_cli("tasks", "add", "T", "--cat", "Ama tasks", "--cat", "Work")
        self.run_cli("categories", "list")
        self.run_cli("categories", "remove", "tasks", "Work")
        res = self.run_cli("categories", "rename", "tasks", "Ama tasks", "Work")
        self.assertTrue(res["ok"])
        task = self.run_cli("tasks", "list")[0]
        self.assertEqual(task["categories"], ["Work"])
        self.assertEqual(task["category"], "Work")

    def test_rename_to_existing_other_name_is_refused(self):
        res = self.run_cli("categories", "rename", "notes", "Work", "Ideas")
        self.assertFalse(res["ok"])
        self.assertEqual(self.run_cli("categories", "list")["notes"], SEED_NOTES)

    def test_remove_keeps_items(self):
        self.run_cli("notes", "add", "n1", "--category", "Work")
        res = self.run_cli("categories", "remove", "notes", "Work")
        self.assertTrue(res["ok"])
        self.assertNotIn("Work", res["notes"])
        self.assertEqual(self.list_notes()[0]["category"], "Work")

    def test_remove_last_name_is_refused(self):
        self.write_categories({"notes": ["Only"]})
        res = self.run_cli("categories", "remove", "notes", "Only")
        self.assertFalse(res["ok"])
        self.assertEqual(self.run_cli("categories", "list")["notes"], ["Only"])

    def test_move_reorders_and_clamps(self):
        res = self.run_cli("categories", "move", "notes", "Finance", "0")
        self.assertEqual(res["notes"][0], "Finance")
        res = self.run_cli("categories", "move", "notes", "Finance", "99")
        self.assertEqual(res["notes"][-1], "Finance")
        self.assertEqual(sorted(res["notes"]), sorted(SEED_NOTES))

    def test_unknown_name_is_an_error(self):
        for args in (
            ("rename", "notes", "Nope", "X"),
            ("remove", "notes", "Nope"),
            ("move", "notes", "Nope", "0"),
        ):
            res = self.run_cli("categories", *args)
            self.assertFalse(res["ok"], args)
            self.assertIn("error", res)

    def test_names_starting_with_dash_work_after_double_dash(self):
        def run(*args):
            out = subprocess.check_output(
                [sys.executable, str(BRIDGE_PATH), *args], env=self.env, text=True
            )
            return json.loads(out)

        res = run("categories", "add", "--json", "--", "notes", "-urgent")
        self.assertTrue(res["ok"], res)
        res = run("categories", "rename", "--json", "--", "notes", "-urgent", "-later")
        self.assertTrue(res["ok"], res)
        self.assertEqual(res["notes"][-1], "-later")

    def test_leading_hash_is_refused(self):
        # The task editor drops a leading # when it reads its categories back.
        res = self.run_cli("categories", "add", "notes", "#home")
        self.assertFalse(res["ok"])
        self.assertEqual(res["error"], "The name cannot start with #.")
        res = self.run_cli("categories", "rename", "notes", "Work", " #job")
        self.assertFalse(res["ok"])
        self.assertEqual(res["error"], "The name cannot start with #.")
        self.assertEqual(self.run_cli("categories", "list")["notes"], SEED_NOTES)

    def test_rename_goal_category_updates_goals(self):
        self.run_cli("goals", "add", "G1", "--category", "Career")
        self.run_cli("goals", "add", "G2", "--category", "Fitness")
        before = self.meta_rev()
        res = self.run_cli("categories", "rename", "goals", "Career", "Job")
        self.assertTrue(res["ok"])
        self.assertEqual(res["changed"], 1)
        self.assertEqual(res["goals"][1], "Job")
        goals = {g["title"]: g["category"] for g in self.run_cli("goals", "list")}
        self.assertEqual(goals, {"G1": "Job", "G2": "Fitness"})
        self.assertGreater(self.meta_rev(), before)

    def item_files(self):
        data = self.tmp / "data" / "quibbit-bridge"
        return {
            name: (data / f"{name}.json").read_text()
            for name in ("notes", "tasks", "goals")
            if (data / f"{name}.json").exists()
        }

    def test_add_remove_move_leave_items_and_rev_alone(self):
        self.run_cli("notes", "add", "n1", "--category", "Work")
        self.run_cli("tasks", "add", "T", "--cat", "Work")
        self.run_cli("goals", "add", "G", "--category", "Career")
        self.run_cli("categories", "list")
        rev = self.meta_rev()
        files = self.item_files()
        self.assertEqual(set(files), {"notes", "tasks", "goals"})
        for args in (
            ("add", "notes", "Health"),
            ("add", "tasks", "Home"),
            ("move", "goals", "Career", "3"),
            ("move", "tasks", "Work", "0"),
            ("remove", "notes", "Work"),
            ("remove", "tasks", "Work"),
            ("remove", "goals", "Career"),
        ):
            res = self.run_cli("categories", *args)
            self.assertTrue(res["ok"], (args, res))
        self.assertEqual(self.meta_rev(), rev)
        self.assertEqual(self.item_files(), files)

    def test_rename_dedupe_keeps_the_first_copy(self):
        # Decided: the first copy stays where it is and the order is kept.
        self.run_cli("tasks", "add", "T", "--cat", "Work", "--cat", "X", "--cat", "Ama tasks")
        self.run_cli("categories", "list")
        self.run_cli("categories", "remove", "tasks", "Work")
        res = self.run_cli("categories", "rename", "tasks", "Ama tasks", "Work")
        self.assertTrue(res["ok"])
        task = self.run_cli("tasks", "list")[0]
        self.assertEqual(task["categories"], ["Work", "X"])

    # ---- a new item with no category gets the first name in its list ----

    def task_by_title(self, title):
        return next(t for t in self.run_cli("tasks", "list") if t["title"] == title)

    def test_task_added_without_category_gets_first_task_name(self):
        self.run_cli("categories", "rename", "tasks", "Main tasks", "Inbox")
        res = self.run_cli("tasks", "add", "T")
        self.assertEqual(res["task"]["categories"], ["Inbox"])
        self.assertEqual(res["task"]["category"], "Inbox")

    def test_task_saved_with_no_category_gets_first_task_name(self):
        tid = self.run_cli("tasks", "add", "T", "--cat", "Work")["id"]
        self.run_cli("categories", "rename", "tasks", "Main tasks", "Inbox")
        res = self.run_cli("tasks", "save", tid, "--cat", "")
        self.assertTrue(res["ok"])
        self.assertEqual(res["task"]["categories"], ["Inbox"])

    def test_goal_new_tasks_get_first_task_name(self):
        self.run_cli("categories", "add", "tasks", "Home")
        self.run_cli("categories", "remove", "tasks", "Main tasks")
        gid = self.run_cli("goals", "add", "G", "--new-task", "Step one")["id"]
        self.run_cli("goals", "save", gid, "--new-task", "Step two")
        self.assertEqual(self.task_by_title("Step one")["categories"], ["Home"])
        self.assertEqual(self.task_by_title("Step two")["categories"], ["Home"])

    # ---- the config is read inside the lock ----

    def test_category_commands_save_over_the_config_on_disk(self):
        """A command works from the config on disk, not the copy main() read
        before it took the lock, so a change made in between is kept."""
        bridge = load_bridge_module()
        bridge.DATA = self.tmp / "data" / "quibbit-bridge"
        bridge.MEDIA = bridge.DATA / "media"
        bridge.CONFIG = self.config_path
        self.run_cli("categories", "list")
        stale = bridge.load_config()
        self.run_cli("categories", "add", "notes", "Health")
        res = bridge.categories_add(argparse.Namespace(type="goals", name="Space"), stale)
        self.assertTrue(res["ok"])
        self.assertIn("Health", res["notes"])
        saved = json.loads(self.config_path.read_text())["categories"]
        self.assertEqual(saved["notes"], SEED_NOTES + ["Health"])
        self.assertEqual(saved["goals"], SEED_GOALS + ["Space"])
        for fn, args in (
            (bridge.categories_rename, argparse.Namespace(type="goals", old="Space", new="Stars")),
            (bridge.categories_move, argparse.Namespace(type="goals", name="Stars", index=0)),
            (bridge.categories_remove, argparse.Namespace(type="goals", name="Stars")),
            (bridge.categories_list, argparse.Namespace()),
        ):
            res = fn(args, stale)
            self.assertTrue(res["ok"], (fn.__name__, res))
            self.assertIn("Health", res["notes"], fn.__name__)
        saved = json.loads(self.config_path.read_text())["categories"]
        self.assertEqual(saved["notes"], SEED_NOTES + ["Health"])
        self.assertEqual(saved["goals"], SEED_GOALS)


if __name__ == "__main__":
    unittest.main()
