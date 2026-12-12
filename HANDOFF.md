# Final Third 0.17

Version 0.17 adds lane selection for supporting midfielders and fullbacks, plus a post-play score breakdown. The scoring weights are unchanged. Gameplay commit a7e2d70 is live at https://final-third-football-iq.vercel.app. Verified READY and exact production HTML, game.js and possession.js.

- club-tactics.js holds the six drills, coordinates and defensive profiles. pitch.js defines units and camera.
- possession.js handles adaptive runs, pressure speed, carry, compact defending, receiving, kicks, chance quality, ranking and scoring. Adjust shotPlan and quality together.
- game.js handles persistent SVG nodes, touch selection, sessions and replay. index.html and style.css hold the layout and versioned links. vercel.json configures static hosting.

Run from the repository root with Node 24.

- node tests/open.cjs sampled 354 situations. Open forward ground passes rose from 428 to 480. Two or more open options rose from 208 to 224 samples. Requires a completed ground pass and 3 m of room at arrival.
- node tests/possession.test.cjs verified 426 recommendations across both pass modes and flanks. Minimum opening gap 4.51 m, earliest unattended loss 5.2 real seconds, maximum opening depth 26.72 m.
- node tests/routes.cjs found 2, 2, 9, 2, 5, 3 distinct first receivers leading to two-pass goals within 25 m in catalog order. Reverse flanks matched.
- node tests/sequences.cjs verified 540 passes in mirrored five-pass sequences including 168 progress, 150 recycle and 222 switch receptions. Maximum defensive depth at reception 28.19 m. No attacking marker overlap at sampled receptions.
- node tests/balance.cjs checked ranking and scoring. Of 100 shots per setup, 86 open and 48 pressured goals at 8–16 m, zero at 40–52 m.
- python tests/browser.py passed with Python Playwright and headless Chromium at 390×844 touch and 1366×768 desktop. Set CHROMIUM to a custom executable if needed. Covers through pass, shoot, replay, next, direct pitch selection and SVG field reuse.
- python tests/rounds.py verified in 0.16 six distinct clubs, identical daily ordering across viewports, six-score averaging, reload, legacy saves and Practice at 390×844 and 1366×768.

Next, playtest first touches and shot variety on physical phones. Shot placement is deterministic. The controlled sweeps are synthetic and do not estimate match conversion rates. Sampling does not prove spacing at every frame.
