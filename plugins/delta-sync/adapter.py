"""Whitelist actual PC China Delta Force extraction records for a public snapshot."""
from __future__ import annotations

import argparse
import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path


MAP_NAMES = {3901: "航天基地 · 机密"}


def nonnegative(value, field):
    if type(value) is not int or not 0 <= value < 1_000_000_000:
        raise ValueError(f"Invalid {field}")
    return value


def build_snapshot(role, report, records, season, queue, updated_at=None):
    if queue != "sol" or type(season) is not int or not 1 <= season <= 9999:
        raise ValueError("Only a valid extraction season is supported")
    if not all(isinstance(item, dict) for item in (role, report, records)):
        raise ValueError("API responses must be objects")
    if any(item.get("state") == "role_not_found" for item in (role, report, records)):
        raise ValueError("Game role was not found")
    for item in (role, report, records):
        result = item.get("result")
        if not isinstance(result, dict) or result.get("error_code") != 0:
            raise ValueError("Upstream query failed")
    if not isinstance(role.get("role_info"), dict):
        raise ValueError("Missing game role")
    season_data = report.get("season") or {}
    sol = season_data.get("sol") if isinstance(season_data, dict) else None
    if not isinstance(sol, dict):
        raise ValueError("Missing extraction season")
    matches_count = nonnegative(sol.get("total_fight"), "total_fight")
    extractions = nonnegative(sol.get("total_escape"), "total_escape")
    kills = nonnegative(sol.get("total_kill"), "total_kill")
    if extractions > matches_count:
        raise ValueError("Extraction count exceeds matches")
    rows = records.get("sols")
    if not isinstance(rows, list) or len(rows) > 20:
        raise ValueError("Invalid battle list")
    matches = []
    for row in rows:
        if not isinstance(row, dict):
            raise ValueError("Invalid battle record")
        map_id = nonnegative(row.get("mapId"), "mapId")
        time = row.get("dtEventTime")
        profit = row.get("ProfitLoss")
        if not isinstance(time, str) or not 1 <= len(time) <= 40:
            raise ValueError("Invalid match time")
        if type(profit) is not int or abs(profit) >= 1_000_000_000_000:
            raise ValueError("Invalid profit/loss")
        matches.append({
            "map": f"{MAP_NAMES[map_id]}（{map_id}）" if map_id in MAP_NAMES else f"地图编号 {map_id}",
            "time": time,
            "kills": nonnegative(row.get("killCnt"), "killCnt"),
            "operatorKills": nonnegative(row.get("killPlayer"), "killPlayer"),
            "assists": nonnegative(row.get("assistCnt"), "assistCnt"),
            "profitLoss": profit,
        })
    return {
        "schemaVersion": 1,
        "updatedAt": updated_at or datetime.now(timezone.utc).isoformat(),
        "source": "delta-force-pc-cn",
        "queue": queue,
        "season": season,
        "player": {},
        "summary": {
            "matches": matches_count,
            "extractions": extractions,
            "extractionRate": round(100 * extractions / matches_count, 1) if matches_count else 0,
            "kills": kills,
        },
        "matches": matches,
    }


def write_snapshot(destination: Path, snapshot: dict, mode: int = 0o600):
    destination.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(prefix=".delta-", dir=destination.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as target:
            json.dump(snapshot, target, ensure_ascii=False, indent=2)
            target.write("\n")
        os.chmod(name, mode)
        os.replace(name, destination)
    finally:
        if os.path.exists(name):
            os.unlink(name)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("input", type=Path, help="Private JSON containing role, report and records responses")
    parser.add_argument("output", type=Path)
    parser.add_argument("--season", type=int, required=True)
    parser.add_argument("--queue", choices=("sol",), required=True)
    args = parser.parse_args()
    payload = json.loads(args.input.read_text(encoding="utf-8"))
    snapshot = build_snapshot(payload["role"], payload["report"], payload["records"], args.season, args.queue)
    write_snapshot(args.output, snapshot)


if __name__ == "__main__":
    main()
