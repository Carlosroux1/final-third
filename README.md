# Final Third 0.8

Live: https://final-third-football-iq.vercel.app

Adaptive attacking runs: initial club pattern only opens the possession; subsequent passes generate local support and runs from current positions, defensive gaps and ball direction. Backward passes trigger recycling and forward passes trigger new attacking phases. Players accelerate and decelerate; pass leads are limited by estimated reachable distance. Suggested passes use the same simulation as actual kicks, revalidated at selection. Up to three suggestions; fewer when space is closed. Direct pitch taps may still attempt risky passes. Synthetic model, not professional tracking data. Three-second decision window preserved.

Files: index.html, style.css, mark.svg, club-tactics.js, possession.js (engine), game.js (UI), tests/possession.test.cjs. Run tests with node tests/possession.test.cjs. No dependencies.
