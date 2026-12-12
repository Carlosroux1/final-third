# Final Third 0.7

Live: https://final-third-football-iq.vercel.app

Independent tactical football game. Original matchday editorial visual identity, responsive pitch/control layout, three suggested outlets, three-second protected reads, automatic power, multi-pass possessions and action replay. Tactical engine uses club-specific run patterns, unique defensive marking assignments, zonal support and short-pass return runs. This is a heuristic model, not a full professional tracking simulation. Replay covers ball-flight actions, not every moment of the possession.

- index.html: semantic UI layout
- style.css: original responsive theme
- mark.svg: original brand mark
- club-tactics.js: scenario catalog, existing source metadata
- possession.js: tactical engine
- game.js: rendering, timers, input, replay, local daily scores
- tests/possession.test.cjs: node tests/possession.test.cjs

No dependencies. Serve with python3 -m http.server 8000. Daily scores are local and versioned; no server leaderboard yet.
