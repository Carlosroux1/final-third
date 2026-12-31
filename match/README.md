# Final Third | Matchday

This standalone, turn-based game runs at /match/ alongside classic Final Third. Serve the repository root over HTTP. No build or external service is required.

## Start a match

1. Select Play vs AI or Two players. Both local players share one device.
2. Choose a club. Rovers favour crosses, City have quick runners and Athletic excel at dribbling. Each club has four starters. Tap a portrait on the formation to compare replacements at that position. Reset lineup restores the preset. In local play, a player already picked by the other side is unavailable.
3. In an AI match, Change switches the opponent. Casual, Standard and Expert affect AI choices and opposition strength. Kick off starts the match.

## Play a turn

- Gold marks the ball carrier. Choose Pass, Make a run, Dribble or Shoot. Pick a teammate on the field or from the portraits. White lines preview the ball path and dashed lines preview movement. The opposition can disrupt the play.
- The green button confirms the move and shows the time it costs. Thinking, changing targets and previewing moves are free. A run moves a teammate while the carrier keeps the ball. Through balls can lead a runner into space. Offside is checked at release.
- On defence, select a tactic and confirm it. The AI picks its attack from the current position without seeing your call. In local play the defender locks a hidden call, then passes the device to the attacker. The recap describes both sides after each turn.
- Each side gets three attacks lasting up to 30 simulated seconds. Situations are mirrored between teams. Every goal counts. A level score after six attacks is a draw. Replay shows the whole attack. Review breaks down the attacker's decisions.
- Use How to play for a refresher. The menu includes animation speed, player profiles during play and a link to the classic game.

## Other modes

Training guides a repeatable near-post run, cutback and finish. Free play and Daily six use preset squads. Complete the tactical objective and score. Daily six uses the UTC date. Starting consumes an attempt even if the tab closes. Match saves, speed and daily results use browser storage under ft-matchday-1. Saves are local to the browser and origin. The classic game's scores are separate.

## Verification

Run from the repository root with Node and Python 3 with Playwright installed.

    node match/tests/engine.cjs
    node match/tests/commentary.cjs
    node match/tests/routes.cjs
    CHROMIUM=/path/to/chromium python3 match/tests/browser.py

The tests cover winning moves on both flanks, draft combinations, defensive behaviour, grading, time, offside, move previews, recaps, team selection, complete matches, local handovers, daily attempts, replays, training, saving and different viewport sizes. These checks do not measure player understanding or real-world conversion rates. Football IQ and mastery are estimates within the game.

The game uses four attackers, four defenders and a defending goalkeeper. There is no online matchmaking. This is a separate preview pending physical device testing and release review.

## Fonts

The locally bundled Latin subsets of Barlow Condensed and Manrope are distributed under the SIL Open Font License. See fonts/Barlow-OFL.txt and fonts/Manrope-OFL.txt.
