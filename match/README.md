# Final Third | Matchday

A standalone turn-based rebuild at /match/ alongside the classic game. Serve the repository root and open /match/. The game runs as static files with no build, external assets or backend.

## Rules

- Pick one of three players at each of four positions. Face the CPU or play on one device. In a local match the defending player makes a hidden call before handing the device over for one attacking action.
- Teams get three attacks each, paired by situation and mirrored between opponents. Each attack has 30 simulated seconds. Only committed actions spend time. Any goal counts in match play. A level score after six attacks is a draw.
- All four attackers are selectable. A run costs time and draws a response while the carrier holds the ball. Passing choices depend on field position. Through balls use the last runner’s direction. The offside check uses the second-last opponent and ball position at release.
- Choose how to defend each CPU move. The CPU selects a move from the current position without seeing the pending call. A seed controls variation in outcomes. Match difficulty affects CPU choices and opposition strength on both sides of the ball.
- Free play and Daily six adapt the six existing football problems to smaller formations. In these modes an objective requires both the tactical principle and a goal. Training uses a repeatable seed. Retries reset the score and the pitch.
- The daily order and starting positions derive from the UTC date. Starting consumes a daily attempt even if the tab closes. Match saves, speed and daily results use the separate ft-matchday-1 browser storage namespace. Old scores are neither overwritten nor converted. Browser storage is local to the origin and is not a cross-device leaderboard.

## Verification

Run from the repository root with Node 24 and Python 3 with Playwright installed.

    node match/tests/engine.cjs
    CHROMIUM=/path/to/chromium python3 match/tests/browser.py

The engine suite exercises two winning builds per situation per flank, every four-player draft combination, defensive reactions, a difficulty sweep, timeouts, offside, score invariants and deterministic outcomes. The browser suite exercises mobile and desktop layouts, a complete fixture, daily attempts, replays, training, local play and persistence.

These are scripted checks. They cannot establish real-world conversion rates or player understanding. Football IQ and mastery are in-game estimates. The four-on-four attack with a defending keeper, phase-based match format and movement model are abstractions. Multiplayer is local. No online matchmaking, accounts, commentary or tracking.

This separate preview does not replace the current game or promote the classic version. Physical phone playtests and release review remain open.
