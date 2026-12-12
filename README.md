# Final Third 0.13

Live: https://final-third-football-iq.vercel.app

Adaptive attacking runs: initial club pattern only opens the possession; subsequent passes generate local support and runs from current positions, defensive gaps and ball direction. Backward passes trigger recycling and forward passes trigger new attacking phases. Players accelerate and decelerate; pass leads are limited by estimated reachable distance. Suggested passes use the same simulation as actual kicks, revalidated at selection. Up to three suggestions; fewer when space is closed. Direct pitch taps may still attempt risky passes. Synthetic model, not professional tracking data. Three-second decision window preserved.

Files: index.html, style.css, mark.svg, club-tactics.js, possession.js (engine), game.js (UI), tests/possession.test.cjs. Run tests with node tests/possession.test.cjs. No dependencies.

Version 0.9: compact match-first UI, plain language, role-based support shape moves all off-ball teammates toward the current or receiving ball carrier. Run plans refresh as the defense changes.

Version 0.10: shared pitch.js geometry, 105×68 m at uniform 5.4 SVG units/m, regulation goal and penalty areas, smaller readable player markers, nearest-player tap selection, goal detection based on displayed posts. Marker and ball sizes are enlarged for visibility. Goal depth is a visual choice, not a regulation dimension.

Version 0.11: automatic forward carrying into available lanes. The carrier checks projected defender positions, slows near pressure, stops if the path closes and retains the three-second decision window. Passing and shooting interrupt the carry; goalkeeper does not auto-carry. Carry motion included in replay sampling.

Version 0.12: protected decision movement advances at 72% normal simulation speed instead of 32%; defenders advance at a reduced rate in the window. Faster support and ball carrying, short dribbling lanes, tactical progression weighting for viable outlets. Three-second clock protection preserved.

Version 0.13: no fixed decision timer. Estimated seconds to pressure/tackle based on current distance, closing speed and contact duration. Time flows normally in space, slows when pressure is imminent; possession time remains finite. Pressure recalculates continuously and on reception. Tactic purpose and method displayed before each play. Estimate is not a guaranteed safe period.
