import unittest

from adapter import build_snapshot


class AdapterTests(unittest.TestCase):
    def setUp(self):
        self.ok = {"result": {"error_code": 0}}
        self.role = {**self.ok, "role_info": {"name": "Private name", "playerId": "private-id"}}
        self.report = {**self.ok, "season": {"sol": {"total_fight": 10, "total_escape": 4, "total_kill": 18},
                                                 "stats": {"solTotalCollectionPrice": "private-value"}}}

    def test_actual_field_names_and_whitelist(self):
        records = {**self.ok, "sols": [{"mapId": 3901, "dtEventTime": "2026-12-04 12:34:56",
                                         "killCnt": 3, "killPlayer": 2, "assistCnt": 1, "ProfitLoss": -250,
                                         "roomId": "private-room", "playerId": "private-id"}]}
        snapshot = build_snapshot(self.role, self.report, records, 12, "sol", "2026-12-04T00:00:00Z")
        self.assertEqual(snapshot["summary"], {"matches": 10, "extractions": 4,
                                                "extractionRate": 40.0, "kills": 18})
        self.assertEqual(snapshot["matches"], [{"map": "航天基地 · 机密（3901）", "time": "2026-12-04 12:34:56",
                                                "kills": 3, "operatorKills": 2, "assists": 1, "profitLoss": -250}])
        self.assertNotIn("private", str(snapshot))

    def test_empty_and_failed_responses(self):
        self.assertEqual(build_snapshot(self.role, self.report, {**self.ok, "sols": []}, 12, "sol")["matches"], [])
        with self.assertRaises(ValueError):
            build_snapshot(self.role, self.report, {"result": {"error_code": 42}}, 12, "sol")
        with self.assertRaises(ValueError):
            build_snapshot(self.role, self.report, {**self.ok, "sols": ["bad"]}, 12, "sol")
        with self.assertRaises(ValueError):
            build_snapshot(self.role, self.report, {**self.ok, "sols": []}, 12, "tdm")


if __name__ == "__main__":
    unittest.main()
