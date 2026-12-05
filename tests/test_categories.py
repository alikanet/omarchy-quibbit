#!/usr/bin/env python3
"""Tests for category lists saved in the bridge config."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

BRIDGE_PATH = Path(__file__).resolve().parent.parent / "bin" / "quibbit-bridge"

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


if __name__ == "__main__":
    unittest.main()
