export function drawListeningThread(ctx, thread, x, y, width, height) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 1000, height / 350);
  for (const { a, b } of thread.segments) {
    const gradient = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    gradient.addColorStop(0, a.artist.color);
    gradient.addColorStop(1, b.artist.color);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.bezierCurveTo((a.x + b.x) / 2, a.y, (a.x + b.x) / 2, b.y, b.x, b.y);
    ctx.stroke();
  }
  for (const point of thread.points.filter((point) => point.y !== null)) {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = point.artist.color;
    ctx.fill();
  }
  ctx.restore();
}
