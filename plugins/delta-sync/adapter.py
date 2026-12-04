"""Convert Delta Force API responses into a small public snapshot.

This module deliberately accepts only named display fields. The upstream API's
envelope is stable, but nonempty battle records have not been verified yet.
"""
from __future__ import annotations

import argparse
import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path


TEXT_FIELDS = {
    "nickname": ("nickname", "role_name", "name"),
    "map": ("map_name", "mapName", "map"),
    "mode": ("mode_name", "modeName", "mode"),
    "result": ("result_name", "resultName", "result"),
    "time": ("battle_time", "battleTime", "start_time", "startTime", "time"),
}
NUMBER_FIELDS = {
    "matches": ("total_count", "totalCount", "matches"),
    "wins": ("win_count", "winCount", "wins"),
    "kills": ("kill_count", "killCount", "kills"),
    "deaths": ("death_count", "deathCount", "deaths"),
    "assists": ("assist_count", "assistCount", "assists"),
    "extractions": ("escape_count", "escapeCount", "extractions"),
}


def pick(source, candidates, kind):
    if not isinstance(source, dict):
        return None
    for key in candidates:
        value = source.get(key)
        if kind == "text" and isinstance(value, str) and value.strip():
            return value.strip()[:120]
        if kind == "number" and type(value) in (int, float) and 0 <= value < 1_000_000_000:
            return value
    return None


def fields(source, mapping, kind):
    return {name: value for name, keys in mapping.items() if (value := pick(source, keys, kind)) is not None}


def build_snapshot(role, report, records, season, queue, updated_at=None):
    if queue not in ("sol", "tdm") or not isinstance(season, int) or season < 1:
        raise ValueError("Invalid season or queue")
    if not all(isinstance(item, dict) for item in (role, report, records)):
        raise ValueError("API responses must be objects")
    if any(item.get("state") == "role_not_found" for item in (role, report, records)):
        raise ValueError("Game role was not found")
    for item in (role, report, records):
        result = item.get("result")
        if not isinstance(result, dict) or result.get("error_code") != 0:
            raise ValueError("Upstream query failed")
    season_data = report.get("season") or {}
    if not isinstance(season_data, dict):
        raise ValueError("Invalid season data")
    list_key = "sols" if queue == "sol" else "tdms"
    rows = records.get(list_key)
    if not isinstance(rows, list) or len(rows) > 1000:
        raise ValueError("Invalid battle list")
    matches = []
    for row in rows:
        if not isinstance(row, dict):
            raise ValueError("Invalid battle record")
        matches.append({**fields(row, TEXT_FIELDS, "text"), **fields(row, NUMBER_FIELDS, "number")})
    role_data = role.get("role_info") or {}
    return {
        "schemaVersion": 1,
        "updatedAt": updated_at or datetime.now(timezone.utc).isoformat(),
        "source": "delta-force-pc-cn",
        "queue": queue,
        "season": season,
        "player": fields(role_data, {"nickname": TEXT_FIELDS["nickname"]}, "text"),
        "summary": fields(season_data, NUMBER_FIELDS, "number"),
        "matches": matches,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("input", type=Path, help="Private JSON containing role, report and records responses")
    parser.add_argument("output", type=Path)
    parser.add_argument("--season", type=int, required=True)
    parser.add_argument("--queue", choices=("sol", "tdm"), required=True)
    args = parser.parse_args()
    payload = json.loads(args.input.read_text(encoding="utf-8"))
    snapshot = build_snapshot(payload["role"], payload["report"], payload["records"], args.season, args.queue)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(prefix=".delta-", dir=args.output.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as target:
            json.dump(snapshot, target, ensure_ascii=False, indent=2)
            target.write("\n")
        os.chmod(name, 0o600)
        os.replace(name, args.output)
    finally:
        if os.path.exists(name):
            os.unlink(name)


if __name__ == "__main__":
    main()
