# Final Third 0.6

Live: https://final-third-football-iq.vercel.app

Six club-specific tactical drills inspired by 2026/27 match analysis: Real Madrid, Barcelona, Arsenal, Manchester City, PSG, Bayern. Source links and match dates live in club-tactics.js. Synthetic formations and player routes, not exact tracking data or real player lineups. Generic engine, three options, continuous possession and three-second protected reading windows preserved.

- club-tactics.js: evidence, scenario setup, coaching objectives.
- possession.js: movement, club-specific patterns, scoring, physics.
- game.js: UI and daily/practice flow.
- tests/possession.test.cjs: run node tests/possession.test.cjs.

No dependencies; serve with python3 -m http.server 8000. Daily scores stored locally by version.
