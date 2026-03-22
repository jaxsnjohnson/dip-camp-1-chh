# Browser Dashboard Sync Guide

- Status: active
- Owner: dm
- Last Updated: 80 BEC, Prelude Week / 2026-03-21

## Canon and Mirror Rule
- Markdown remains authoritative for prose truth, intent, and DM reasoning.
- JSON mirrors in `docs/data/` are display-oriented summaries for the browser dashboard.

## Required Sync Rule
- Any change to trackers, assets, districts, sites, archive state, player summaries, faction summaries, or NPC summaries must update both the markdown source and the matching JSON mirror in the same commit.

## Practical Workflow
1. Update the markdown source of truth first.
2. Update the matching JSON mirror in `docs/data/`.
3. Preview the dashboard through a local static server from the repo root.
4. Confirm the changed entity still renders and links back to the intended markdown source.

## Hosting Note
- The dashboard is designed as a GM-only control board.
- Source links work best when the repo root is being served locally and `/docs/` is opened in the browser.
- A docs-only public host is not a safe deployment model for live play.
