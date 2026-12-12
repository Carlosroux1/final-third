# Final Third 0.5

Live: https://final-third-football-iq.vercel.app

Continuous 11v11 possession. Every reception (and initial start) grants three real-time seconds of slow-motion protected reading, with the possession clock paused. Passing early is allowed; the window ends on release. Normal interceptions apply during flight; normal pressing resumes when the window expires. Three suggested passing outlets update with the field. All teammates remain selectable. Tap a player to auto-select ground/long lofted pass; optionally select Through ball first. Shoot by tapping goal or Shoot. Off-ball run planner reacts to ball carrier and defensive line, with support, overlaps, cutbacks and channel runs. Runs are heuristic, not full professional match AI. Daily scores are versioned locally.

- index.html: interface and styles
- possession.js: formations, runs, pass suggestions, pressing, physics and scoring
- game.js: UI, rendering, timing and game flow
- tests/possession.test.cjs: `node tests/possession.test.cjs`
- vercel.json: hosting

Serve with `python3 -m http.server 8000`; no dependencies.
