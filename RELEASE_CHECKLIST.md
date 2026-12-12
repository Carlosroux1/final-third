# Release checklist — gameplay foundation
Record commit SHA, test environment, actual observed evidence, date and reviewer. Never mark a check passed based on an assumption.
## Before merge
- [ ] Full engine suite passes in native Node (tests/*.cjs).
- [ ] Browser smoke and regression tests pass on actual Chromium, including all six scenarios, shot menu, retry and daily save.
- [ ] Verify UI at 320×568, 390×844 and landscape; no clipped controls, no accidental taps through menus.
- [ ] Each scenario has two successful distinct tactical routes on each flank; objective scorer recognizes both.
- [ ] Countdown freezes play and does not consume possession time; pass/shot selection pauses; retry replaces attempt.
- [ ] Driven, finesse and lob have distinct trajectories; chip can exploit advanced keeper; keeper does not leave goal recklessly; no shot type dominates across every situation.
- [ ] Review shot balance and grading with actual playtest data, not synthetic success counts alone.
- [ ] Test physical iOS and Android. Record device/browser and issues.
- [ ] Five first-time players finish a scenario without coaching. Record confusion, completion rate, time to first action, and comments; fix blockers and retest.
- [ ] Independent review by Calvo or another developer; Carlos approves merge and release.
## Release
- [ ] Record previous production deployment for rollback.
- [ ] Merge reviewed SHA; deploy exactly that main commit.
- [ ] Confirm production alias READY and correct commit; smoke test public URL.
- [ ] Log limitations and rollback instructions. Update HANDOFF.md and roadmap status.
## Bug reporting
Include scenario, starting flank, device/browser, steps, expected vs actual, screenshot/video if available, severity (critical / major / minor). Critical means cannot start/finish, broken controls, lost results, or unrecoverable crash.
