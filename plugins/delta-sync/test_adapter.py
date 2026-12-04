import unittest

from adapter import build_snapshot


class AdapterTests(unittest.TestCase):
    def test_whitelists_public_fields_and_keeps_empty_records(self):
        ok = {"result": {"error_code": 0}}
        snapshot = build_snapshot(
            {**ok, "role_info": {"nickname": "玩家", "openid": "secret"}},
            {**ok, "season": {"total_count": 12, "win_count": 7, "cookie": "secret"}},
            {**ok, "sols": [{"map_name": "零号大坝", "kill_count": 3, "access_token": "secret"}]},
            12, "sol", "2026-12-04T00:00:00Z"
        )
        self.assertEqual(snapshot["summary"], {"matches": 12, "wins": 7})
        self.assertEqual(snapshot["matches"], [{"map": "零号大坝", "kills": 3}])
        self.assertNotIn("secret", str(snapshot))
        self.assertEqual(build_snapshot(ok, ok, {**ok, "sols": []}, 12, "sol")["matches"], [])

    def test_rejects_failed_upstream_and_invalid_rows(self):
        ok = {"result": {"error_code": 0}}
        with self.assertRaises(ValueError):
            build_snapshot(ok, ok, {"result": {"error_code": 42}}, 12, "sol")
        with self.assertRaises(ValueError):
            build_snapshot(ok, ok, {**ok, "sols": ["bad"]}, 12, "sol")


if __name__ == "__main__":
    unittest.main()
