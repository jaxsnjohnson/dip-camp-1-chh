# Player Packet Export

- Status: active
- Owner: dm
- Last Updated: 80 BEC, Prelude Week / 2026-03-22

Use this workflow to generate print-ready HTML for day-one player packets. The canonical source remains markdown. HTML and PDF are generated artifacts.

## Current Export Path
1. Write or update the packet markdown in `04_players/<player>/`.
2. Run:

```sh
./scripts/export_player_packet.sh 04_players/kristina-chh/day-one-packet.md
```

3. Open the generated HTML in `exports/player-packets/`.
4. Use the browser or macOS print dialog to save the file as PDF.

## Notes
- The export uses `pandoc`.
- Styling is defined in [templates/player-packet-print.css](/Users/jaxsnjohnson/github/dip-camp-1-chh/templates/player-packet-print.css).
- The HTML wrapper is defined in [templates/player-packet-html-template.html](/Users/jaxsnjohnson/github/dip-camp-1-chh/templates/player-packet-html-template.html).
- EB Garamond is preferred when installed locally.
- If EB Garamond is unavailable, the export falls back to strong built-in serif faces.
- The final PDF step is manual for now. No local LaTeX engine or browser-PDF CLI is assumed.
