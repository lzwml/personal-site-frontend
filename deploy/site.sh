#!/usr/bin/env bash
set -euo pipefail

script="$(readlink -f -- "${BASH_SOURCE[0]}")"
repo="$(cd -- "$(dirname -- "$script")/.." && pwd)"
files=(
  index.html content.html projects.html lab.html now.html honor.html delta.html
  styles.css modern.css honor.css delta.css script.js honor.js delta.js honor.sample.json delta.sample.json
  design-preview/index.html design-preview/honor.html design-preview/preview.css design-preview/preview.js
)

for file in "${files[@]}"; do
  if [[ ! -f "$repo/$file" ]]; then
    printf 'Missing site file: %s\n' "$repo/$file" >&2
    exit 1
  fi
done

sudo nginx -t
if [[ "${1:-}" == '--check' ]]; then
  printf 'Site files and Nginx configuration are valid.\n'
  exit 0
fi
if [[ $# -gt 0 ]]; then
  printf 'Usage: %s [--check]\n' "$0" >&2
  exit 2
fi

release="/var/www/personal-releases/$(date +%Y%m%d-%H%M%S)"
next_link="/var/www/.personal-next-$$"
sudo install -d -m 0755 "$release"
for file in "${files[@]}"; do
  sudo install -d -m 0755 "$(dirname "$release/$file")"
  sudo install -m 0644 "$repo/$file" "$release/$file"
done

sudo ln -s "$release" "$next_link"
sudo mv -Tf "$next_link" /var/www/personal
sudo systemctl reload nginx
printf 'release=%s\n' "$release"
