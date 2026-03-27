# Prelude to Iron Campaign Ops Repository

- Status: active
- Owner: dm
- Last Updated: 80 BEC, Prelude Week / 2026-03-21

This repository is the canonical prep and operations workspace for *Prelude to Iron*. BookStack is the publishing layer for selected cleaned-up material, but campaign truth starts here.

## What Lives Here
- `00_admin/`: organizer rules, naming standards, workflow, and calendar usage.
- `01_setting/`: stable canon about the world, power blocs, magical assumptions, city districts, and site registry.
- `02_campaign/`: scenario-specific docs for *Prelude to Iron*.
- `03_factions/`: hidden faction briefs tracking goals, assets, pressure points, and active operations.
- `04_players/`: one folder per player/faction pairing with hidden dossiers, player-facing packets, private logs, and evolving state.
- `05_dm_ops/`: the daily operating system for running the campaign behind the curtain, including board state, adjudication, archive truth, and NPC roster.
- `06_scratchpads/`: disposable idea capture. Fast notes belong here first.
- `docs/`: GM-only static dashboard entry and JSON mirrors for browser-based campaign management.
- `exports/`: generated print-ready packet exports and other derived handout artifacts.
- `templates/`: reusable document patterns for dossiers, player packets, orders, briefings, cables, and events.

## Operating Rules
- Treat this repo as private DM-only material during live play.
- Canon only lives in `01_setting/`, `02_campaign/`, `03_factions/`, `04_players/`, or `05_dm_ops/` after promotion.
- Scratchpads are capture-first. Do not over-edit them during live operations.
- Every major doc starts with status, owner, and last-updated metadata.
- In-world dating uses the campaign convention in [00_admin/calendar-and-naming.md](/Users/jaxsnjohnson/github/dip-camp-1-chh/00_admin/calendar-and-naming.md).

## Daily Navigation
Start here when running a live day:
1. Read [05_dm_ops/dm-playbook.md](/Users/jaxsnjohnson/github/dip-camp-1-chh/05_dm_ops/dm-playbook.md).
2. Confirm the hidden board in [05_dm_ops/starting_state/day-zero-board-state.md](/Users/jaxsnjohnson/github/dip-camp-1-chh/05_dm_ops/starting_state/day-zero-board-state.md) and [05_dm_ops/starting_state/asset-roster.md](/Users/jaxsnjohnson/github/dip-camp-1-chh/05_dm_ops/starting_state/asset-roster.md).
3. Use [05_dm_ops/resolution-and-communications.md](/Users/jaxsnjohnson/github/dip-camp-1-chh/05_dm_ops/resolution-and-communications.md) to resolve collisions and delays.
4. Open the current resolution sheet in [05_dm_ops/daily_resolution](/Users/jaxsnjohnson/github/dip-camp-1-chh/05_dm_ops/daily_resolution).
5. Update tracker state in [05_dm_ops/trackers/tracker-specs.md](/Users/jaxsnjohnson/github/dip-camp-1-chh/05_dm_ops/trackers/tracker-specs.md).
6. Check relevant faction briefs in `03_factions/`.
7. Update each affected player dossier in `04_players/`.

## Player Packet Export
- Player-facing day-one handouts live alongside the hidden player folders in `04_players/`.
- Export instructions live in [00_admin/player-packet-export.md](/Users/jaxsnjohnson/github/dip-camp-1-chh/00_admin/player-packet-export.md).
- Run `./scripts/export_player_packet.sh <packet-markdown>` to generate print-ready HTML in `exports/player-packets/`.
- Save the generated HTML to PDF through the browser or macOS print dialog.

## Browser Dashboard
- The GM dashboard entry lives at [docs/index.html](/Users/jaxsnjohnson/github/dip-camp-1-chh/docs/index.html).
- Serve the repo root over a local static server and open `/docs/` so markdown source links resolve correctly.
- This dashboard is not safe for public hosting during live play. The JSON mirrors in `docs/data/` expose hidden campaign data to the browser.
- Sync rules for the markdown canon and JSON mirrors live in [00_admin/browser-dashboard-sync.md](/Users/jaxsnjohnson/github/dip-camp-1-chh/00_admin/browser-dashboard-sync.md).

## Initial Validation Checklist
- Lore, player intel, runtime ops, and rough ideas each have a clear home.
- One day of adjudication can be run from a single resolution sheet plus tracker references.
- Each player folder can be updated independently without cross-contaminating knowledge.
- Debrief-ready logs exist from day one.
