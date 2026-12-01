# Personal site frontend preview

A static, multi-page frontend design for a personal site. The public repository contains layout and interaction code only; article cards use illustrative placeholder copy.

## Preview

Run `python -m http.server 4173` in this directory, then open `http://localhost:4173/`.

## Pages

Home, content, projects, lab, and now are separate HTML pages. The lab visualizer is a local visual demo and does not read any personal account data.

The Honor of Kings experiment at `honor.html` accepts a local JSON file and derives a match count, win rate, favorite hero, and recent match list. `honor.sample.json` contains fictional data. The import stays in browser memory and makes no account request. A private export can use the schema below; real personal data must stay out of this public repository.

An optional [Honor sync plugin](plugins/honor-sync/README.md) provides local QR binding with Honor Camp and writes `honor.data.json`. The file is gitignored and automatically displayed when present. No login token is placed in frontend code. It can also convert data from an existing self-hosted match dashboard.

```json
{
  "updatedAt": "2026-12-01",
  "player": { "displayName": "Name", "season": "Season", "rank": "Rank" },
  "matches": [
    { "playedAt": "2026-12-01 20:00", "mode": "Ranked", "hero": "Hero", "result": "win", "kills": 8, "deaths": 2, "assists": 9 }
  ]
}
```

## Before a public site launch

Replace the temporary name and sample content, choose the domain, configure HTTPS, and connect a separate release workflow.

