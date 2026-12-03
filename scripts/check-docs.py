#!/usr/bin/env python3
"""Check relative Markdown links in tracked project documents."""

from pathlib import Path
import re
import subprocess
from urllib.parse import unquote

root = Path(__file__).resolve().parents[1]
files = subprocess.check_output(
    ['git', 'ls-files', '-z', '*.md'], cwd=root
).decode('utf-8').split('\0')
missing = []
checked = 0

for name in filter(None, files):
    file = root / name
    for target in re.findall(r'(?<!!)\[[^]]+\]\(([^)]+)\)', file.read_text(encoding='utf-8')):
        if target.startswith(('http://', 'https://', 'mailto:', '#')):
            continue
        path = unquote(target.split('#', 1)[0])
        if not path:
            continue
        checked += 1
        if not (file.parent / path).exists():
            missing.append(f'{name}: {target}')

print(f'Checked {checked} relative Markdown links.')
if missing:
    print('\n'.join(missing))
    raise SystemExit(1)
