(function(g) {
  const scale = 5.4,
    width = 105 * scale,
    height = 68 * scale,
    cx = 300,
    cy = 185;
  const P = {
    scale,
    width,
    height,
    cx,
    cy,
    left: cx - width / 2,
    right: cx + width / 2,
    top: cy - height / 2,
    bottom: cy + height / 2,
    goalWidth: 7.32 * scale,
    goalDepth: 2 * scale,
    penaltyDepth: 16.5 * scale,
    penaltyWidth: 40.32 * scale,
    goalAreaDepth: 5.5 * scale,
    goalAreaWidth: 18.32 * scale,
    penaltySpot: 11 * scale,
    centerRadius: 9.15 * scale,
    cornerRadius: scale,
    playerRadius: 3.2,
    ballRadius: .6,
    markerRadius: 7.3,
    tapRadius: 20
  };
  P.goalTop = cy - P.goalWidth / 2;
  P.goalBottom = cy + P.goalWidth / 2;
  P.view = {
    x: 278,
    y: -5,
    width: 326,
    height: 380
  };
  g.FTPitch = Object.freeze(P)
})(globalThis);
