# Final Third — living handoff

**Read [GAME_DESIGN_GUIDELINES.md](GAME_DESIGN_GUIDELINES.md) before any gameplay, UI, scenario or scoring change.** It records research-backed design intent, owner-approved constraints and evidence requirements. Read RELEASE_CHECKLIST.md for milestone acceptance; verify current branch and workflow instead of treating older notes below as current status.

## Historical baseline — 0.23 candidate

Version 0.22 uses throughRun in possession.js to predict a moving interception point, carry momentum into reception and match the preview in game.js. Gameplay commit da916f6 is live at https://final-third-football-iq.vercel.app. Confirmed READY and all three changed application files matched production.

- club-tactics.js holds the six drills, coordinates and defensive profiles. pitch.js defines units. index.html rotates the world group and game.js inverts its screen transform for taps.
- possession.js handles adaptive runs, pressure speed, carry, compact defending, receiving, kicks, chance quality, ranking and scoring. Adjust shotPlan and quality together.
- game.js handles persistent SVG nodes, touch selection, sessions and replay. index.html and style.css hold the layout and versioned links. vercel.json configures static hosting.

Run from the repository root with Node 24.

- node tests/through.cjs sampled 106 moving runners per type. Ground and lob completions beyond the original last outfielder rose from 22 and 36 to 24 and 68. All 68 ground and 84 lob receptions were within 20 degrees of the initial heading. Tests also check mirrored cuts and offside at release.
- node tests/lob.cjs completed 36 of 48 forward chips, including 18 where the ground through ball failed. python tests/aerial.py checks both aerial buttons, empty space and goal aim.
- node tests/cross.cjs checked 32 mirrored deliveries (24 completed, 8 intercepted). python tests/cross.py checked retargeting, eligibility and delivery at 320×568, 390×844 and 844×390.
- node tests/skill.cjs checked 12 mirrored feints, cooldown, interrupting with a pass and a covered tackle.
- node tests/open.cjs sampled 354 situations per timing set. In first-second samples, open options rose from 866 to 916 versus 0.20. Later forward options rose from 544 to 576. Requires a completed ground pass and 3 m of room at arrival.
- node tests/possession.test.cjs verified 432 recommendations across both pass modes and flanks. Minimum opening gap 4.51 m, earliest unattended loss 5.2 real seconds, maximum opening depth 26.72 m.
- node tests/routes.cjs found 4, 3, 9, 5, 5, 5 distinct first receivers leading to two-pass goals within 25 m in catalog order. Reverse flanks matched.
- node tests/sequences.cjs verified 540 passes in mirrored five-pass sequences including 204 progress, 120 recycle and 216 switch receptions. Maximum defensive depth at reception 28.00 m. No attacking marker overlap at sampled receptions.
- node tests/balance.cjs checked ranking and scoring. Of 100 shots per setup, 86 open and 48 pressured goals at 8–16 m, zero at 40–52 m.
- python tests/browser.py passed with Python Playwright and headless Chromium at 390×844 touch and 1366×768 desktop. Set CHROMIUM to a custom executable if needed. Covers feint, through pass, shoot, replay motion and endpoint, next, direct pitch selection and SVG field reuse.
- python tests/controls.py exercised forced rank reversals, temporary closures, selection pause and cancellation and tap target placement at 320×568, 390×844, 430×932, 844×390 and 1366×768.
- python tests/rounds.py verified six distinct clubs, identical daily ordering across viewports, six-score averaging, reload, legacy saves and Practice at 390×844 and 1366×768.

Next, playtest first touches and shot variety on physical phones. Shot placement is deterministic. The controlled sweeps are synthetic and do not estimate match conversion rates. Sampling does not prove spacing at every frame.

## Resume in regular ChatGPT

Repository https://github.com/Carlosroux1/final-third on main. Read this file first. Use the latest GitHub commits for each file. A version already listed as verified should be regression-tested, not rebuilt. Preserve the six drills, receiver-first pause, all five deliveries, automatic carrying, skill, replay, upward camera, practice and mobile controls. No difficulty modes yet.

Pending work, approved during playtesting

1. Tactical response stage complete. node tests/tactics.cjs verifies six second phases on both flanks and a false-nine hold versus step. Opening maximum center-back displacement grew from 0.37 to 3.84 m. Arsenal uses lateral gaze as an orientation proxy. All existing Node tests passed. UI release candidate includes this verified tactical stage. Grading and coach comparisons remain pending.
2. Replace 60-point goal weighting. Record coordinates, timing, delivery, pressure and viable alternatives at release, chance creation, line breaks, key passes, assists and pre-assists. Grade reading 25, decisions 20, creation 20, tactical execution 15, timing 10, finishing 10. Never reward raw pass totals. Keep the style report independent of points.
3. Show historical coach/team resemblances with evidence from actual choices and an insufficient-sample fallback. Keep versioned results separate from old local scores. Test a complete six-play session including reload and sharing. Publish only verified commits to the existing Vercel project final-third-football-iq and check live bytes. Update this section after every stage.

Run all Node tests with `for f in tests/*.cjs; do node "$f" || exit 1; done`. Run browser tests with Python Playwright, setting CHROMIUM to the executable if needed. The previous compatible fallback used the chromium.br binary in alixaxel/chrome-aws-lambda, decompressed with Node zlib.brotliDecompressSync.

## 0.23 playtester feedback
- Distinct turquoise carrier fill and outline, current player shown in the hint, control disappears during ball flight and transfers on reception; replay records possession. Tackled player and turnover are explicitly identified. Pass types, skill and shoot have distinct inline SVG icons. No new controls or timing changes.
- Rechecked tactical, possession and route tests plus simulated DOM for carrier transfer and flight; actual physical phone testing remains pending. Production status to verify separately.

## 0.24 candidate — grading v1
- New grading.js records release-time alternatives, coordinates, pressure, elapsed simulation time, outcome, chance-quality change and bypassed opponents. Six capped scores: reading 25, decisions 20, creation 20, execution 15, timing 10, finishing 10. No raw pass totals. Heuristics are not validated IQ or xG measures. Tactical style comparisons remain a separate future stage.
- New daily storage namespace ft-grade1-daily; earlier results preserved under their old key. In-progress daily results saved after every completed play. Session shares include category averages.
- Grading, balance, possession, tactics, mirrored sequences, and routes checked in a JS simulation harness; browser tests pending. Production not changed. Review and approve PR before merge and deployment.

- Additional checks: skill, cross, lob, open and through suites also passed in the JS harness. Mock DOM daily session completed all six rounds, partial and final reloads, correct averaging, and preserved the old storage key. Actual Chromium and physical-phone tests remain pending. PR #2 is open for review. Collaboration policy: feature branches only; Carlos authorizes merges and releases.

## 0.25 candidate — attacking style
- style-profile.js compares short combinations, vertical progression and wide play against available alternatives, not the final grade or club scenario. Minimum eight comparable choices across three plays, with mixed/insufficient fallbacks; only viable selected passes count. Three historical coaching references, not a statistical resemblance model or evaluation of defending. Stored as compact per-play counts and included in sharing; older grading saves still load and may have insufficient evidence.
- Targeted style tests and six live engine scenario simulations passed in JS harness. Browser and physical-phone tests pending. Added to PR #2, production unchanged.

- Historical coaching references explicitly show past team tenures (Guardiola City 2016–2026, Klopp Liverpool 2015–2024, Conte Inter 2019–2021); not current jobs. Reference links checked against Coaches' Voice analysis. Style regression passed.

## v0.26 guided scenarios candidate
- 3-second frozen read period on start, reception and back from delivery selection. Direct player selection remains available during the countdown; optional shortcuts remain. Delivery selection pauses indefinitely. Countdown excluded from match time. Retry scenario resets the identical seed/flank and replaces that round's attempt, not an extra result.
- Alternate actual opening flank after shuffle. Explicit goal for each tactic, with observable setup and execution criteria; 40/100 for scenario objective, reading 15, decisions 15, creation 15, timing 5, finishing 10. New save namespace preserves old results. Objective checks, grading and balance tested via JS harness. Browser and physical phone verification pending; criteria need live route calibration. No production update until approval.

## v0.27 shot selection candidate
- Shoot opens a frozen menu: driven, finesse, lob (chip). SI gravity, approximate horizontal drag, distinct launch speeds/heights and finesse bend; keeper reaction and height-dependent saves. Keeper closes angle on isolated central attackers near box, retreats on passes. Simplified physics, not real-world validated. Shot type recorded. Targeted simulation results: shots, balance, grading passed. Full browser/device verification pending. No production change.

- Follow-up: finesse curves around the keeper rather than toward his center; keeper commitment persists at close range and save reach tuned. Shot menu freeze/back/execution passed mock interface. Engine tests shots, balance, mirrored sequences and routes passed. Full browser/device testing pending.

## Product governance
Read ROADMAP.md and RELEASE_CHECKLIST.md first. Milestone 1 is active. Do not begin art, retention, or social features before the gameplay gate. Record real evidence; simulations do not substitute for native browser or physical playtests. No production change without Carlos approval.

## v0.28 gameplay clarity candidate
- Daily Play again uses same seed; Free play unlimited random sessions. New save namespace. Mission visible during play, expandable briefing and full play breakdown. Five-second read windows, 78% live simulation speed, quicker off-ball acceleration and synchronized through runs. Eight historical coaching examples grouped by observed pass choice; tentative for small samples; no manufactured match when no passes. Not a validated similarity model. Targeted checks: style passed; sequences passed; possession passed. Native browser/phone and remaining movement checks outstanding; production unchanged.

- v0.28.1: removed global live slowdown so improved off-ball running speed is not cancelled; five-second decision buffer remains. Expandable decision breakdown on every final result. open lanes failed: assert; routes passed; through passes failed: 108 != 106; shots passed. Mock six-round session and same-day repeat passed. Browser/physical-device verification still required.

- v0.28.2: calibrated off-ball acceleration and speed against the original open-lane thresholds instead of lowering them. Runner target speed 49 vs 47, support 44 vs 43, acceleration 85 vs 72, through-run speed 48 vs 46. Through-pass test retains minimum sample and compares success behind the line as a rate rather than requiring exactly 106 eligible runners. tests/open.cjs passed; tests/through.cjs passed; tests/sequences.cjs passed; tests/possession.test.cjs passed; tests/routes.cjs passed; tests/shots.cjs passed.

## v0.29 candidate — friendlier grading and full-team movement guides
- Each off-ball attacker exposes its actual steering destination from shape(), with gold solid primary runs and pale dashed supporting runs; stationary destinations use a small dot. Selected pass previews remain distinct. No movement physics changes. Active legend explains both colors.
- Mission setup earns 22/40, useful buildup 8/40, full mission 40/40. Saved shots can earn up to six finishing points based on chance quality; smaller turnover penalties. Friendly feedback and exact outcome remain visible. Separate daily storage namespace. Checks: objectives passed; grading passed; sequences passed; open lanes passed; movement guides passed. Browser/device visual validation and owner release approval pending.

## v0.29.1 candidate — player attributes (concept by Desiree)
- Position tags on both teams, paused Players roster with ratings, receiver pace/crossing hint. Fictional role-based profiles, not real athlete ratings. Bounded modifiers for movement, delivery speed, shot quality and defensive reach. Full engine regression and mobile checks REQUIRED before release; syntax/profile smoke passed. Credit in CREDITS.md and in-app panel.

- v0.29.2: pace modifier calibrated to retain open-lane thresholds (906 early, 826 sustained). tests/through.cjs passed; tests/sequences.cjs passed; tests/routes.cjs passed; tests/shots.cjs passed. Attribute ratings are preliminary balancing values, not calibrated player data. Browser/phone checks pending.

## v0.29.3 candidate — continuous attacking flow
- Anticipated attacking plans around predicted reception, separate from defensive marking's current-carrier plans. Actual receiver path exposed in flight frames. Flight transitions and tactics passed. Further regressions and UI validation pending.

- UI: interpolated flight frames, actual ball position and run guides visible during delivery. Real movement for up to 650 ms after reception before the existing five-second read window; settles early under immediate danger and cannot force a turnover during this grace period. Optional receiver shortcuts default off (enable in match briefing); pass types prioritized and action area stays fixed. Native browser/device validation pending.

- Tuned anticipated flight runs to blend 72% of tactical destination with ordinary formation support. Existing open-lane thresholds and 540-pass mirrored sequence/spacing checks passed (944 early open, 868 sustained, maximum depth 27.79 m). tests/flight-flow.cjs passed; tests/tactics.cjs passed; tests/through.cjs passed. Native browser and physical-device review still pending.

## v0.29.5 candidate — unified gameplay screens
- One stylesheet replaces layered layout overrides. Briefing, gameplay and review use explicit states. One fixed-size (non-overlay) action deck, mission and clock above pitch, optional shortcuts remain available. Review shows score bars, exact result and expandable decisions. Added movement-direction chevrons from actual velocity and corrected stale role labels on mirrored scenarios. No new physics tuning in this step.
- Eight-second opening read; three-second simple receptions, five-second switch/recycle/pressure receptions. Menu and inspection pauses remain untimed. Existing safe settling interval retained. Native browser/device tests required before acceptance; production unchanged.

- v0.29.6: visible current-possession Restart during focused play. Compact short-screen sizing. Replaced obsolete shortcut-dependent browser/controls tests with pitch-first, stable deck, 8-second freeze, player inspection, review bars and retry assertions; corrected daily save key in rounds.py. Mock full-session test on v0.29.5 passed. These Playwright scripts are authored but not executed here (container cannot resolve GitHub); physical tests still required.

- v0.29.7: owner-approved release candidate reduces opening read from eight to five seconds, retaining adaptive three/five-second receptions and untimed menus. Players may act immediately during read periods. Browser/physical-device acceptance remains outstanding. Updated browser countdown assertion.

## v0.29.8 candidate — game welcome
- Explicit initial home explains six tactical situations, mission-based score, how to select teammates and actions, run colors, five-second opening read and paused menus. Daily and Free play enter existing briefing; daily label reflects saved progress/results. Home is available outside active play; current active restart unchanged. No gameplay/scoring changes. Browser tests updated to enter through the home screen; native browser and device checks pending.

## v0.29.9 candidate — readable player labels
- Shirt numbers centered within both sides' markers. Separate role-only tags choose collision-free positions within the visible pitch, prioritizing ball carrier and selected receiver. Hide the tag if no safe placement exists; all roles remain in Players panel. No gameplay changes. Geometry tests cover both flanks and flight frames; actual mobile readability remains unverified.

## Owner decision — 2026-12-12
Release approved v0.29.9 patch. Remain on v0.29.x until every criterion in RELEASE_CHECKLIST.md is met, evidenced and signed off by Carlos. No exceptions via routine patch approval. Milestone 1 remains open; no Milestone 2 work yet. 372 simulated states passed label-placement geometry checks on the label fix; physical readability, native browser, full regression and independent acceptance remain outstanding.

## v0.29.10 candidate — shot menu and opening instructions
- Explicit pre-play and countdown guidance: players begin moving after the five-second opening hold; actions are available immediately. Shot menu gets an explicit two-row layout in the shared action deck; hidden delivery/shot controls disabled outside their own mode, shot selection guarded against repeat activation, cancel restores controls and read time. Updated browser checks for paused shot menu, hit testing and stable deck. No engine/score changes. Native/physical browser review pending; no milestone promotion.

## v0.29.11 candidate — focused UX
- Research-led progressive disclosure: simple pass/through actions, aerial passes behind More passes, cross when relevant, full position labels optional, less prominent support arrows, one compact mission/clock header, no active legend duplication, detailed grading collapsed by default. All physics and scoring retained. New optional one-possession training mode uses real simulation, briefly demonstrates motion then holds for untimed decisions. Training not included in daily saves; successful pass unlocks shooting. Native device verification pending.

- Focused UX mock flow passed for both passing menus, shot/cancel, untimed training freeze, passing/shooting and daily save isolation. Added training browser regression and updated aerial/cross/control tests for progressive menus. Explicitly retain shot descriptions, pre-play player inspection and actual through/lob guide selection. No native browser tests executed yet.

- Fixed immediate live-state rendering on Start: focused position labels update before the opening hold, and training's short demonstration stops on selection or inspection.

## v0.29.12 candidate — anticipatory movement and receiving
- Primary run candidates now consider defender velocity over a 0.32-second horizon with modest weighting and a small continuity preference for viable existing targets. Ground/loft/cross receivers retain 52–64% of their incoming velocity depending on defensive room; through runners retain existing 88%. This is a conservative heuristic, not a validated physical first-touch model. No new scenario, scoring or UI changes beyond prior v0.29.11.
- In JS adapter checks: 540 mirrored passes, open lanes (940 early, 868 sustained; both thresholds passed), tactics, through/lob alignment and lead, flight flow, guides, routes, shots, possession, profiles and label geometry passed. Predictive planning changed the target in 2/36 sampled moving-vs-static defender states. Through-ball delivery counts were 68/108 ground through and 88/108 lob through; threshold checks passed but counts are lower than earlier samples. Further tuning and native/browser/device testing required. All v0.30 gates remain open.

## v0.29.13 candidate — physics and interaction polish, no feature expansion
- Keep the existing control vocabulary. The read strip now presents one concise state (opening countdown, paused, ball in flight, live, under pressure or training turn). Flight animation samples real simulation timestamps, updates the visible clock while the ball travels and represents altitude upward on the rotated field rather than sideways. Loft rendering now uses the same height as interception calculations; attempted lowering of loft collision height was rejected because open-lane regression failed. No changes to pass collision outcomes intended.
- Driven/finesse shots use a bounded low-flight envelope rather than unrealistic high arcs on long strikes, with existing endpoints, duration and chip ballistic arc preserved. This is an approximation, not full ball aerodynamics. 300-shot synthetic balance sweep unchanged (98/100 close, 0/100 far, 50/100 pressured); close shots still need balancing with playtest data. v0.30 acceptance gate remains open. No extra stats, controls, scenarios or difficulty levels.

## v0.29.14 candidate — seamless actions and pacing
- Playtester Jaleel identified pauses between actions. Opening read reduced 5→3 seconds; no automatic reception freeze. First touch uses one second of continuous simulation at 45→100% speed, and menus retain unlimited decision time. Cancel restores only remaining opening time, not a new read window. Training remains untimed.
- Four main actions Dribble, Skill, Pass, Shoot. Pass button pauses for target selection; direct teammate tap is a shortcut. Single delivery menu: Soft (existing ground), Strong (18% faster, tighter reception tolerance and reduced retained momentum), Through, Lob through, Loft, contextual Cross. Dribble requests a modest safe carry boost using existing space checks, not manual joystick control. Three shot types retained. No new scenarios or sliders. Style classifier includes strong ground passes. Actual mobile layout and playtester pacing confirmation remain required.

- Candidate validation (JS adapter): 540 passing sequences, open lanes, tactical scenarios, through alignment and shot envelopes passed. Compared 108 eligible/noncarrier choices on both flanks at 0.35 seconds: 86 both-success deliveries (all strong passes faster), 2 soft-only, 4 strong-only. Mock UI verified targeting, menu pauses/cancel, continuous movement and clock after reception, shots, untimed training and daily save isolation. Browser fixtures updated to new control layout; native browser/device validation remains pending. Preserve the same daily save key. Soft uses the existing ground pass; Strong changes only delivery speed/reception mechanics.

## v0.29.15 candidate — real-match missions and mandatory finish
- All six briefings use documented historical match examples with dates, tactical explanations, explicit in-game steps and source links. These are adapted scenarios, not exact recreations. Formation geometry remains unchanged pending route validation.
- A mission passes only if the required tactical pattern is completed AND the terminal outcome is Goal!; otherwise retry. Partial scores are feedback only. Failed attempts do not advance or enter daily results. New save namespace retains earlier scores without treating them as passed missions. Training remains optional and may be exited without success.
- Soft and Strong ground passes explicitly labeled; strong included among grading alternatives. Briefing expanded by default; concise active header. Fixed tray dimensions and shortened receiver hint after native Chromium found shifting controls. Tests updated for goal gate and persistence fixture; fixture is not evidence of actual successful tactical routes. Verify all routes, both flanks, physical devices and CI before promotion or release.

## v0.29.16 candidate — controls before kickoff
- Visible quick controls on home and each pre-play screen; full explanations remain expandable. Direct pitch selection switches between teammates and goal, carrier returns to main controls, empty pitch cancels without executing; fixed contextual tray retains fallback buttons. No overlay or new game mechanic. Instructions disappear in play. Native tests updated for instruction visibility; direct retargeting/aim/cancel still require verification. No release approval yet.

## v0.29.17 candidate — first-attempt assessment and tactical mastery
- Football IQ is now a separate simulation-derived first-attempt decision score (reading 35, selection 35, risk 20, creation 10), independent of goal conversion and mission points. The required pattern plus goal remains the mastery gate. Daily baseline persists across reload/retry/replay; an interrupted first attempt has no baseline score and is disclosed in coverage. Training unscored. New versioned daily save namespace preserves earlier results.
- Detailed coaching route examples are revealed after the first attempt; historical context and tactical objective remain visible before play. Feedback compares actual release-time options and gives a concrete alternative when justified. Coaching style comparison uses only first-attempt choices with multiple available tactical categories and requires eight choices across three attempts.
- This is a model-based game assessment, not a validated IQ test; current scoring covers passes and shots, not independent dribble/skill decisions, eye-tracking or unassisted real-world cognition. Full route, persistence, browser and human playtest evidence still required; no release without approval.

## v0.29.19 candidate — objective precision and timing audit
- False-nine credit now requires No. 9 receiving and releasing a runner, or a forward delivery exploiting a center-back actually assigned to No. 9 and stepping out. Generic center-back movement is insufficient. Cutback reception must be within 12 m of the center axis (previous 20 m allowed a switch to masquerade as a cutback). No delivery type is mandatory; geometry matters. Rotation requires the relevant same-side winger/fullback pairing, not two unrelated wide players.
- All 24 recorded mission routes passed actual engine simulation in the JS adapter after these changes; cutback fixtures replaced with central receptions. Two direct false-nine bypass examples found before the change were rejected correctly; genuine marker-based bypass has a synthetic positive test but not yet a verified engine goal route. Do not claim all alternate tactical solutions validated.
- Stress audit: add the same simulated delay of 0.15, 0.35 or 0.65 seconds before EVERY action on each fixed route and flank. Results (successes out of 4 per delay): Madrid 0/2/2, Barça 2/0/0, Arsenal 2/2/2, City 2/2/0, PSG 2/0/0, Bayern 4/4/4. Total 30/72. These are fixed-sequence sensitivity checks, not human completion rates: a player can adapt to the changing pitch. Interceptions, shot outcomes, route geometry and changing cross eligibility contribute. No physics or blanket difficulty changes made. Next test alternate viable deliveries at later decision windows and review first-touch/pressure with human playtest data. Native workflow and physical-device checks outstanding; no deployment.

## v0.29.20–0.29.21 candidate
- One-tap retry and optional tactic review; completed mission progress; no timing/physics easing. 36 sampled standard opening windows retained two viable receivers.
- Added alternate carriers/geometry for each of six scenarios and mirrored flanks, 24 starting configurations. Madrid recovering defense begins with four goal-side defenders; Bayern low block begins with ten on standard start; City has stronger early pressure. Context labels and context-aware pass evaluation. 48 fixture routes passed JS adapter before final contextual grading edit, which did not change physics or objective criteria. Native tests of exact candidate, historical sources and adaptive timing for alternate starts still need confirmation. Daily save namespace versioned.
- Design standard added at GAME_DESIGN_GUIDELINES.md, revision 1. Future changes must reference this standard and log evidence, not simply expand features. No production deployment or v0.30 approval in this work.

## v0.29.22 candidate — adaptive support without new controls
- Players choose supporting spaces with awareness of teammates' reserved destinations, not just current positions. Keep existing decision windows, runs, passing actions, scoring and defensive pressure. A separate closing-lane weighting experiment was not adopted because sampled opening options did not improve.
- Compared 96 sampled opening states: 8 pairs of support targets closer than 25 units before, 0 after; minimum target separation rose from 14.67 to 35.02 units, with 780 viable receiver opportunities both before and after. All 48 recorded tactical goal routes still passed in the JS adapter. Across 144 sampled post-reception states, at least five viable passing options and a weak-side option remained available; not proof of complete adaptive goal routes or human completion rates. Added tests/adaptive-support.cjs.
- Previous native engine failure was the old universal 30 m defensive-depth limit during transition sequences; use the existing scenario-specific bounds (35 m transition, 30 m settled), retaining attacker separation and mirrored-result tests. Native CI on this candidate still needs verification. No deployment.

## Single-attempt daily candidate
Owner approved no daily retries. Daily scores now reserve a zero/abandoned row before starting, replace it with the actual outcome when the attack ends, and include all six outcomes in results. Free play/training keep retries. New browser-local save namespace deliberately separates legacy retry-based daily results. Tests cover reload after starting, locked daily result, and free-play reset; native regression pending. No production release.

## Three-action / pace candidate
Owner accepted playtest feedback: Dribble, Pass, Shoot only. Contextual dribble uses the existing carry or a feint against a committed presser if space exists. No added skill rating. Live non-training simulation advances 5% faster per wall-clock second; ball flight and shot physics, opening read period, menu pause and training unchanged. Fixed wall-time benchmark: 48/48 at 1.05, 46/48 at 1.08, 1.10 and 1.15. This is timing sensitivity, not a human success-rate estimate. Previous single-attempt candidate 68e7322d passed native engine and browser CI (49339959032). New tests pending. No deployment.

## Decision scoring audit candidate
Production v0.29.30 main dbd66399 passed native engine/browser (49378569769) and deployed to dpl_6tpRHLvNGg5uUqBe2eCCCXy84Xty. In 24 opening configurations, completing the top-ranked pass and then taking no further action until tackle/keeper claim/time expiry left IQ unchanged in all 24. Candidate counts such unresolved terminal loss as one zero risk observation only. Previous reading, selection and creation are preserved. This is a provisional scoring heuristic requiring playtest calibration; not a validated IQ measure. Saved/scored identical shot decisions remain equal. Shot-type/aim scoring and independent dribble assessment still outstanding. No production change. When releasing a revised scoring model, avoid mixing scores from different models in the same daily challenge; schedule a day-boundary change or version the session without enabling a same-day retry.

## Shot-selection audit candidate
Previously all shot types and aim choices from the same position received identical decision values. Candidate grades a bounded release-time geometry heuristic: planned target margin/height, distance from keeper at current depth, pressure on finesse and chip suitability against an advanced keeper. Compares three types and representative aims alongside available passes. No actual goal outcome enters the suitability score; physics, goalkeeper behavior, mission criteria unchanged. This is not xG or a calibrated goal probability. Current-keeper geometry is an approximation, not a full forecast of keeper movement. Added controlled shot-selection tests. Native regression and human validation pending. No production deployment.
