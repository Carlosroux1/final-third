# Final Third 0.2

Live: https://final-third-football-iq.vercel.app

Serve locally with `python3 -m http.server 8000`. No dependencies.

- `index.html`: interface and styling.
- `scenarios.js`: 12 original scenarios and 12 mirrored variations.
- `engine.js`: player movement, offside, interception, ball flight, power and scoring.
- `game.js`: UI, daily selection, practice, timers and animations.
- `tests/engine.test.cjs`: run with `node tests/engine.test.cjs`.
- `vercel.json`: static hosting.

Daily scores use a new local storage key for v0.2. Defenders follow scripted movement and proximity-based interceptions, not full autonomous AI. No global leaderboard yet.
