// A still foil treatment for PNG exports; the live card uses pointer-driven CSS.
export function drawTradingCardFinish(ctx, width, height, thread = null) {
  ctx.save();
  const rim = ctx.createLinearGradient(0, 0, width, height);
  [
    [0, "#e4d4f3"],
    [0.2, "#8c92b6"],
    [0.4, "#e4bcd0"],
    [0.65, "#9fc6c5"],
    [0.82, "#e8dcf2"],
    [1, "#8e82aa"],
  ].forEach(([stop, color]) => rim.addColorStop(stop, color));
  ctx.strokeStyle = rim;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(22, 22, width - 44, height - 44, 28);
  ctx.stroke();
  // The front's fine foil edge repeats the same monthly curve as the card.
  // Missing months remain gaps; the pattern is never invented from a seed.
  if (thread?.eligible) {
    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.5;
    for (const { a, b } of thread.segments) {
      const x = (point) => 48 + (point.x / 1000) * (width - 96);
      const y = (point) => 27 + ((point.y - 48) / 244) * 9;
      const ink = ctx.createLinearGradient(x(a), 0, x(b), 0);
      ink.addColorStop(0, a.artist.color);
      ink.addColorStop(1, b.artist.color);
      ctx.strokeStyle = ink;
      for (const bottom of [false, true]) {
        const ya = bottom ? height - y(a) : y(a);
        const yb = bottom ? height - y(b) : y(b);
        ctx.beginPath();
        ctx.moveTo(x(a), ya);
        ctx.bezierCurveTo(
          (x(a) + x(b)) / 2,
          ya,
          (x(a) + x(b)) / 2,
          yb,
          x(b),
          yb,
        );
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.strokeStyle = "#ffffff30";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(38, 38, width - 76, height - 76, 17);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(26, 26, width - 52, height - 52, 24);
  ctx.clip();
  const foil = ctx.createLinearGradient(0, height * 0.1, width, height * 0.8);
  [
    [0, "#c2b4ed00"],
    [0.2, "#d4b8ed"],
    [0.38, "#e8bbcc"],
    [0.5, "#bee4df"],
    [0.62, "#e8d9bd"],
    [0.8, "#c5b9eb"],
    [1, "#c2b4ed00"],
  ].forEach(([stop, color]) => foil.addColorStop(stop, color));
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = foil;
  ctx.fillRect(0, 0, width, height);
  const glare = ctx.createRadialGradient(
    width * 0.24,
    height * 0.15,
    0,
    width * 0.24,
    height * 0.15,
    width * 0.85,
  );
  glare.addColorStop(0, "#ffffff");
  glare.addColorStop(0.4, "#ffffff30");
  glare.addColorStop(1, "#ffffff00");
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = glare;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
