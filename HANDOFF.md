# Final Third 0.21

Version 0.21 rotates the SVG group to attack upward, keeping pitch units unchanged. Teammates accelerate and adjust earlier. Pass now always stays on the ground. Loft and Lob through are independent aerial deliveries. Gameplay commit 8a05c88 is live at https://final-third-football-iq.vercel.app. Verified READY and exact production copies of all five changed application files.

- club-tactics.js holds the six drills, coordinates and defensive profiles. pitch.js defines units. index.html rotates the world group and game.js inverts its screen transform for taps.
- possession.js handles adaptive runs, pressure speed, carry, compact defending, receiving, kicks, chance quality, ranking and scoring. Adjust shotPlan and quality together.
- game.js handles persistent SVG nodes, touch selection, sessions and replay. index.html and style.css hold the layout and versioned links. vercel.json configures static hosting.

Run from the repository root with Node 24.

- node tests/lob.cjs completed 38 of 48 forward chips, including 14 where the ground through ball failed. python tests/aerial.py checks both aerial buttons, empty space and goal aim.
- node tests/cross.cjs checked 32 mirrored deliveries (24 completed, 8 intercepted). python tests/cross.py checked retargeting, eligibility and delivery at 320×568, 390×844 and 844×390.
- node tests/skill.cjs checked 12 mirrored feints, cooldown, interrupting with a pass and a covered tackle.
- node tests/open.cjs sampled 354 situations per timing set. In first-second samples, open options rose from 866 to 916 versus 0.20. Later forward options rose from 544 to 576. Requires a completed ground pass and 3 m of room at arrival.
- node tests/possession.test.cjs verified 426 recommendations across both pass modes and flanks. Minimum opening gap 4.51 m, earliest unattended loss 5.2 real seconds, maximum opening depth 26.72 m.
- node tests/routes.cjs found 3, 2, 8, 3, 3, 3 distinct first receivers leading to two-pass goals within 25 m in catalog order. Reverse flanks matched.
- node tests/sequences.cjs verified 540 passes in mirrored five-pass sequences including 204 progress, 120 recycle and 216 switch receptions. Maximum defensive depth at reception 28.00 m. No attacking marker overlap at sampled receptions.
- node tests/balance.cjs checked ranking and scoring. Of 100 shots per setup, 86 open and 48 pressured goals at 8–16 m, zero at 40–52 m.
- python tests/browser.py passed with Python Playwright and headless Chromium at 390×844 touch and 1366×768 desktop. Set CHROMIUM to a custom executable if needed. Covers feint, through pass, shoot, replay motion and endpoint, next, direct pitch selection and SVG field reuse.
- python tests/controls.py exercised forced rank reversals, temporary closures, selection pause and cancellation and tap target placement at 320×568, 390×844, 430×932, 844×390 and 1366×768.
- python tests/rounds.py verified six distinct clubs, identical daily ordering across viewports, six-score averaging, reload, legacy saves and Practice at 390×844 and 1366×768.

Next, playtest first touches and shot variety on physical phones. Shot placement is deterministic. The controlled sweeps are synthetic and do not estimate match conversion rates. Sampling does not prove spacing at every frame.
