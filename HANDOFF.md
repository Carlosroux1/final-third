# Final Third 0.14

Phase 1 follows f92d308. Use git log -1 --oneline for this checkpoint.
Local verification before release. Production at inspection was 0.13.

- club-tactics.js holds the six drills, starting coordinates and defensive profiles.
- pitch.js defines pitch units and the attacking half camera.
- possession.js owns movement, adaptive runs, press, cover, runner tracking, pressure speed, kick simulation and scoring.
- game.js handles input, SVG, session, replay and daily results. index.html and style.css hold layout and versioned asset links. vercel.json configures static hosting.

Run from repository root with Node 24.

- node tests/possession.test.cjs checked 432 suggested kicks, all three pass phases, acceleration, slow motion and unattended tackles. Minimum initial separation 4.51 m, earliest loss 5.2 real seconds, maximum outfield depth 26.72 m in unattended openings.
- node tests/routes.cjs found 6, 2, 6, 7, 8, 8 distinct first receivers leading to two-pass goals within 25 m in catalog order. Reverse flanks matched.
- python tests/browser.py passed at 390×844 touch and 1366×768 desktop with Playwright and Chromium. Set CHROMIUM for a custom executable.

Next work covers shot difficulty, pass ranking, receiving, scoring, touch and SVG reuse. Physics are synthetic. The opening tests do not establish full-match realism.
