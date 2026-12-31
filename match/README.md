# Final Third | Matchday

A standalone, turn-based football game at /match/ alongside the original Final Third. Serve the repository root over HTTP. No build or external services are required.

## One-touch match

1. Press Play as Rovers or select another club first. Rovers favour crosses, City have quick runners and Athletic excel at dribbling. The game supplies both lineups and a computer opponent.
2. Gold marks the player with the ball. Tap a teammate or their mint name tag to pass. Dribble and Shoot each take one tap. The game picks a technique and shot placement from the current situation.
3. Each side gets three attacks. Thinking is free. Moving, passing and shooting use some of the 30 seconds on the attack clock. A goal, shot, turnover or expired clock ends the attack. Use Next attack to move on. Your team automatically defends against the computer.
4. Press Full time after six attacks. The team with more goals wins. A level score is a draw. Rematch keeps the same clubs, lineups and difficulty.

On a phone held upright, attack toward the goal at the top. In landscape and on desktop, attack to the right. Rotating the screen changes the view without spending a move. Match settings lets you change starters, opponent and AI difficulty before kickoff.

## Full controls

Open the match menu and select Full controls to choose techniques, off-ball runs, shot placement and defensive tactics. Select One-touch controls to switch back. The match keeps the current score, position and clock. Saved games from before one-touch play open with full controls.

- On attack, choose Pass, Make a run, Dribble or Shoot. White lines preview the ball path and dashed lines preview movement. The green button confirms the move and shows its time cost. Offside is checked at release.
- On defence, choose a tactic and confirm it. The AI picks its attack from the current position without seeing your defensive call. In a local match the defender locks a hidden call and passes the device to the attacker.
- Replay shows the attack. Decision review breaks down the attacker's choices. Football IQ and mastery are estimates within the game.

## More modes

Two players share one device. Training teaches full controls with a repeatable near-post run, cutback and finish. Free play and Daily six use preset squads. Complete the tactical objective and score. Daily six uses the UTC date and consumes an attempt when it starts, even if the tab closes.

Match saves, speed and daily results use browser storage under ft-matchday-1. Saves are local to the browser and origin. The classic game's scores are separate. There is no online matchmaking.

## Verification

Run from the repository root with Node and Python 3 with Playwright installed.

    node match/tests/engine.cjs
    node match/tests/quick.cjs
    node match/tests/commentary.cjs
    node match/tests/routes.cjs
    CHROMIUM=/path/to/chromium python3 match/tests/browser.py

Tests cover one-touch assistance, both camera orientations, live rotation, winning moves on both flanks, draft combinations, defensive behaviour, grading, time, offside, move previews, recaps, team selection, complete matches, local handovers, daily attempts, replays, training, saving and different viewport sizes. They do not measure player understanding or real-world conversion rates. This independent preview still needs testing on physical devices and release review.

## Fonts

The locally bundled Latin subsets of Barlow Condensed and Manrope are distributed under the SIL Open Font License. See fonts/Barlow-OFL.txt and fonts/Manrope-OFL.txt.
