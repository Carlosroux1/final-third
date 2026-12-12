# Final Third 0.3

Live: https://final-third-football-iq.vercel.app

Continuous 11v11 tactical possessions: tap any teammate, choose ground/through/loft, shoot at goal. Automatic power is default; manual is optional. 35-second shared clock, defensive pressing and interception, five-pass retention objective, offside, full possession scoring. Six original tactical setups with mirrored variants.

- index.html: layout and styles
- possession.js: continuous game state, formation, defensive movement, flight and scoring
- game.js: rendering, controls and daily/practice flow
- tests/possession.test.cjs: run with `node tests/possession.test.cjs`
- legacy engine/scenarios are not used in v0.3 (available in previous commit)

No dependencies. Serve with `python3 -m http.server 8000`. Daily scores are local and versioned separately. Simplified simulation rather than professional football physics; no online multiplayer.
