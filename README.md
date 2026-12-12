# Final Third

A daily soccer IQ game. Five tactical decisions per daily challenge, plus unlimited practice.

Live beta: https://final-third-football-iq.vercel.app

## Run locally

Open `index.html` in a browser, or serve the folder with `python3 -m http.server 8000` and open http://localhost:8000.

## Source map

- `index.html`: complete beta UI, CSS, SVG pitch, tactical scenario catalog, countdown, scoring, daily challenge and device-local result storage.
- `vercel.json`: static hosting configuration.

No dependencies, secrets or backend are required. Daily scores are local, not a global leaderboard. Keep the current game playable while extracting independent modules for the engine, scenarios and UI in future revisions.

## Verification checklist

- Complete five daily plays, including a timeout; confirm score and result screen.
- Reload after completing the daily challenge; confirm the saved result.
- Start practice and play another round.
- Test narrow mobile and desktop layouts; check keyboard controls and share action.

## Next milestones

Direct player selection, animated pass resolution, timing and power, expanded original scenario catalog, then optional accounts and server-validated leaderboards.
