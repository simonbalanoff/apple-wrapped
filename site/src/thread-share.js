import { buildListeningThread } from "./insights/listening-thread.js";
import { shareCanvas, drawText, downloadCanvas } from "./share-canvas.js";
import { MONTHS } from "./slideshow/format.js";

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
export async function saveListeningThread(data) {
  const thread = buildListeningThread(data);
  if (!thread.eligible) throw Error("Not enough monthly winners.");
  const { canvas, ctx } = shareCanvas(data.year, data.demo, "thread");
  drawText(ctx, "My listening thread.", 72, 235, {
    size: 70,
    weight: 500,
    lines: 1,
  });
  drawText(
    ctx,
    `${thread.artists.length} monthly headliners. ${thread.points.length} returned months.`,
    72,
    330,
    { size: 30, lines: 2, color: "#d7cfe0" },
  );
  drawListeningThread(ctx, thread, 72, 430, 936, 370);
  drawText(
    ctx,
    `${new Intl.NumberFormat("en-US").format(thread.maximum)} min`,
    72,
    450,
    { size: 20, color: "#c5bad2" },
  );
  drawText(ctx, "0 min", 72, 790, { size: 20, color: "#c5bad2" });
  MONTHS.forEach((month, i) =>
    drawText(ctx, month.slice(0, 3), 72 + (44 + i * 83) * 0.936 - 15, 835, {
      size: 17,
      width: 65,
      lines: 1,
      color: thread.points.some((p) => p.month === i + 1)
        ? "#d7cfe0"
        : "#81758f",
    }),
  );
  drawText(
    ctx,
    "Height: monthly minutes. Color: top artist. Gaps: missing data.",
    72,
    920,
    { size: 23, color: "#c5bad2", lines: 1 },
  );
  thread.artists.slice(0, 6).forEach((artist, i) => {
    const x = 72 + (i % 2) * 480,
      y = 1000 + Math.floor(i / 2) * 56;
    ctx.fillStyle = artist.color;
    ctx.beginPath();
    ctx.arc(x + 6, y - 8, 5, 0, Math.PI * 2);
    ctx.fill();
    drawText(ctx, artist.name, x + 26, y, { size: 25, width: 420, lines: 1 });
  });
  if (thread.artists.length > 6)
    drawText(
      ctx,
      `And ${thread.artists.length - 6} more monthly headliners.`,
      72,
      1190,
      { size: 22, color: "#c5bad2" },
    );
  await downloadCanvas(
    canvas,
    `apple-wrapped-${data.year}-listening-thread${data.demo ? "-sample" : ""}.png`,
  );
}
