"""Read a bound PC China account and write a curated extraction snapshot."""
import argparse
import json
import sys
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

from adapter import build_snapshot, write_snapshot


SESSION = Path('/home/admin/personal-site/plugins/delta-sync/data/session.json')
KEY = Path('/home/admin/.config/personal-site/delta-api-key')
PRIVATE = Path('/home/admin/personal-site/delta.data.json')
PUBLIC = Path('/var/www/personal-data/delta.data.json')


def query(path, session_id, key):
    request = Request(f'http://127.0.0.1:8765/v1/sessions/{session_id}/{path}',
                      headers={'Authorization': f'Bearer {key}', 'X-User-ID': 'personal-site-owner'})
    with urlopen(request, timeout=30) as response:
        return json.load(response)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--season', type=int, required=True)
    parser.add_argument('--publish', action='store_true')
    args = parser.parse_args()
    session_id = json.loads(SESSION.read_text(encoding='utf-8'))['sessionId']
    if not isinstance(session_id, str) or not 16 <= len(session_id) <= 128 or not all(c.isalnum() or c in '-_' for c in session_id):
        raise ValueError('Invalid stored session')
    key = KEY.read_text(encoding='utf-8').strip()
    role = query('role', session_id, key)
    report = query(f'report?season={args.season}&queue=sol', session_id, key)
    records = query('records?queue=sol&size=20', session_id, key)
    snapshot = build_snapshot(role, report, records, args.season, 'sol')
    write_snapshot(PRIVATE, snapshot)
    if args.publish:
        write_snapshot(PUBLIC, snapshot, 0o640)
    print(json.dumps({'season': args.season, 'matches': len(snapshot['matches']),
                      'published': args.publish, 'summaryAvailable': snapshot['summary']['matches'] > 0}))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError, OSError, URLError) as error:
        print(f'Sync failed: {type(error).__name__}', file=sys.stderr)
        raise SystemExit(1) from None
