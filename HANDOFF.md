# Final Third 0.20

Version 0.20 pauses on receiver selection. Pass, Through and contextual Cross appear in the thumb controls. Back resumes play. Wide players can deliver an aerial cross to a runner near the box. Gameplay commit 3b62cf8 is live at https://final-third-football-iq.vercel.app. Verified READY and exact production files for HTML, CSS, game.js and possession.js.

- club-tactics.js holds the six drills, coordinates and defensive profiles. pitch.js defines units and camera.
- possession.js handles adaptive runs, pressure speed, carry, compact defending, receiving, kicks, chance quality, ranking and scoring. Adjust shotPlan and quality together.
- game.js handles persistent SVG nodes, touch selection, sessions and replay. index.html and style.css hold the layout and versioned links. vercel.json configures static hosting.

Run from the repository root with Node 24.

- node tests/cross.cjs checked 36 mirrored deliveries (24 completed, 12 intercepted). python tests/cross.py checked retargeting, eligibility and delivery at 320×568, 390×844 and 844×390.
- node tests/skill.cjs checked 12 mirrored feints, cooldown, interrupting with a pass and a covered tackle.
- node tests/open.cjs sampled 354 situations. Open forward ground passes rose from 480 to 544. Two or more open options rose from 224 to 238 samples. Requires a completed ground pass and 3 m of room at arrival.
- node tests/possession.test.cjs verified 430 recommendations across both pass modes and flanks. Minimum opening gap 4.51 m, earliest unattended loss 5.2 real seconds, maximum opening depth 26.72 m.
- node tests/routes.cjs found 3, 2, 9, 3, 6, 4 distinct first receivers leading to two-pass goals within 25 m in catalog order. Reverse flanks matched.
- node tests/sequences.cjs verified 540 passes in mirrored five-pass sequences including 246 progress, 108 recycle and 186 switch receptions. Maximum defensive depth at reception 28.70 m. No attacking marker overlap at sampled receptions.
- node tests/balance.cjs checked ranking and scoring. Of 100 shots per setup, 86 open and 48 pressured goals at 8–16 m, zero at 40–52 m.
- python tests/browser.py passed with Python Playwright and headless Chromium at 390×844 touch and 1366×768 desktop. Set CHROMIUM to a custom executable if needed. Covers feint, through pass, shoot, replay motion and endpoint, next, direct pitch selection and SVG field reuse.
- python tests/controls.py exercised forced rank reversals, temporary closures, selection pause and cancellation and tap target placement at 320×568, 390×844, 430×932, 844×390 and 1366×768.
- python tests/rounds.py verified six distinct clubs, identical daily ordering across viewports, six-score averaging, reload, legacy saves and Practice at 390×844 and 1366×768.

Next, playtest first touches and shot variety on physical phones. Shot placement is deterministic. The controlled sweeps are synthetic and do not estimate match conversion rates. Sampling does not prove spacing at every frame.
