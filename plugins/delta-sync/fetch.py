"""Fetch one Delta Force API page and publish only adapter-approved fields.

Requires a previously authenticated session in the locally hosted API service.
Credentials are read from the environment and never written to the snapshot.
"""
import argparse
import hashlib
import hmac
import json
import os
import secrets
import sys
import time
import urllib.error
import urllib.request

from adapter import build_snapshot


def request(path, user_id):
    base = os.environ.get("DELTA_API_ORIGIN", "http://127.0.0.1:8765").rstrip("/")
    if base != "http://127.0.0.1:8765":
        raise ValueError("Only the local Delta API origin is supported")
    key = os.environ["DELTA_API_KEY"]
    secret = os.environ["DELTA_API_SECRET"]
    stamp = str(int(time.time()))
    nonce = secrets.token_hex(16)
    canonical = "\n".join(("GET", path, stamp, nonce, user_id, hashlib.sha256(b"").hexdigest()))
    signature = hmac.new(secret.encode(), canonical.encode(), hashlib.sha256).hexdigest()
    headers = {"X-API-Key": key, "X-Timestamp": stamp, "X-Nonce": nonce,
               "X-User-ID": user_id, "X-Signature": signature}
    req = urllib.request.Request(base + path, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as response:
        return json.load(response)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--session", required=True, help="Existing authenticated session ID")
    parser.add_argument("--season", type=int, required=True)
    parser.add_argument("--queue", choices=("sol", "tdm"), default="sol")
    parser.add_argument("--output", required=True, help="Private staging JSON path")
    args = parser.parse_args()
    if not args.session or any(c not in "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_" for c in args.session):
        parser.error("Invalid session ID")
    user_id = os.environ["DELTA_USER_ID"]
    base = f"/v1/sessions/{args.session}"
    role = request(base + "/role", user_id)
    report = request(base + f"/report?season={args.season}&queue={args.queue}", user_id)
    records = request(base + f"/records?size=20&queue={args.queue}", user_id)
    snapshot = build_snapshot(role, report, records, args.season, args.queue)
    from pathlib import Path
    destination = Path(args.output)
    destination.parent.mkdir(parents=True, exist_ok=True)
    import tempfile
    fd, name = tempfile.mkstemp(prefix=".delta-", dir=destination.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as target:
            json.dump(snapshot, target, ensure_ascii=False, indent=2)
            target.write("\n")
        os.chmod(name, 0o600)
        os.replace(name, destination)
    finally:
        if os.path.exists(name):
            os.unlink(name)
    print(f"Wrote curated snapshot with {len(snapshot['matches'])} records to {destination}")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, urllib.error.URLError) as exc:
        print(f"Delta sync failed: {type(exc).__name__}", file=sys.stderr)
        raise SystemExit(1) from None
