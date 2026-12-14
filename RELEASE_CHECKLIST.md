# Release checklist — gameplay foundation
Record commit SHA, test environment, actual observed evidence, date and reviewer. Never mark a check passed based on an assumption.
## Hard v0.30 acceptance gate
Every checkbox below requires recorded evidence. v0.29.x patch releases may be approved by Carlos while the gate remains open; these do not count as milestone acceptance. No version promotion to v0.30 until all criteria pass and Carlos signs off.
## Before milestone merge
- [ ] Review GAME_DESIGN_GUIDELINES.md against current candidate; document exceptions, evidence and owner decisions. Verify actual match contexts, diverse routes, adaptive decision windows and separate assessment/mastery.
- [ ] Full engine suite passes in native Node (tests/*.cjs).
- [ ] Browser smoke and regression tests pass on actual Chromium, including all six scenarios, shot menu, free-play retry and daily save, failed daily attacks, abandoned attacks, and no daily retry/reset.
- [ ] Verify UI at 320×568, 390×844 and landscape; no clipped controls, no accidental taps through menus.
- [ ] Each of the six scenarios has at least two distinct objective-completing tactical routes on each flank (24 documented routes minimum); objective scorer recognizes both. No unavoidable opening turnovers.
- [ ] All attacking players reposition naturally during delivery and after reception, with coherent directional changes, first touches and coordinated supporting runs; verify across all scenarios and both flanks.
- [ ] Home screen, match briefing, pitch controls, label readability, position/attribute inspection and review have a consistent, intuitive flow. Movement and role indicators remain legible on small screens.
- [ ] Demonstrate that role attributes produce tactically meaningful, balanced effects on running, delivery, finishing and interceptions without invalidating viable routes.
- [ ] Verify transparent, fair grading and decision breakdowns; coach comparisons reflect observed choices and disclose insufficient or tentative evidence.
- [ ] Countdown freezes play and does not consume possession time; pass/shot selection pauses; free-play retry replaces practice attempt; daily failures advance and reload cannot retry.
- [ ] Driven, finesse and lob have distinct trajectories; chip can exploit advanced keeper; keeper does not leave goal recklessly; no shot type dominates across every situation.
- [ ] Review shot balance and grading with actual playtest data, not synthetic success counts alone.
- [ ] Test physical iOS and Android. Record device/browser and issues.
- [ ] Five first-time players finish a scenario without coaching. Record confusion, completion rate, time to first action, and comments; fix blockers and retest.
- [ ] Independent review by Calvo or another developer; Carlos approves merge and release.
## Milestone release
- [ ] Record previous production deployment for rollback.
- [ ] Merge reviewed SHA; deploy exactly that main commit.
- [ ] Confirm production alias READY and correct commit; smoke test public URL.
- [ ] Log limitations and rollback instructions. Update HANDOFF.md and roadmap status.
## Bug reporting
Include scenario, starting flank, device/browser, steps, expected vs actual, screenshot/video if available, severity (critical / major / minor). Critical means cannot start/finish, broken controls, lost results, or unrecoverable crash.

## Evidence rules
Use the exact candidate SHA. Record scenario/flank, device and browser, observed results, and reviewer. Distinguish mock UI and simulated engine results from native browser and physical-device testing. Regression evidence for older commits is provisional until rerun on the milestone candidate. All critical or major gameplay/usability blockers must be resolved and retested. Explicit Carlos approval is required after every checkbox is verified.

## Usability targets (v0.29.11)
- [ ] Five new testers explain the objective within 10 seconds and complete a first pass within 15 seconds of starting, without external coaching.
- [ ] Training demonstrates movement, passing and shooting without altering daily results.
- [ ] Primary controls have at least 44×44 CSS-pixel touch targets; no overlap, accidental actions or scrolling in normal tested mobile gameplay.
