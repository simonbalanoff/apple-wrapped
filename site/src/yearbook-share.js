import {
  shareCanvas,
  drawText,
  loadArtwork,
  drawArtwork,
  downloadCanvas,
} from "./share-canvas.js";
import { MONTHS } from "./slideshow/format.js";
export async function saveYearbook(data, months) {
  const { canvas, ctx } = shareCanvas(data.year, data.demo, "yearbook", {
    data,
  });
  drawText(ctx, "Your year in songs.", 60, 185, {
    size: 66,
    weight: 500,
    lines: 1,
  });
  const images = await Promise.all(
    months.map((item) => loadArtwork(item.song)),
  );
  for (let month = 1; month <= 12; month++) {
    const index = months.findIndex((item) => item.month === month);
    const song = months[index]?.song;
    const x = 60 + ((month - 1) % 4) * 240,
      y = 250 + Math.floor((month - 1) / 4) * 330;
    drawText(ctx, MONTHS[month - 1], x, y, {
      size: 26,
      weight: 500,
      width: 220,
      lines: 1,
    });
    if (song) {
      drawArtwork(ctx, images[index], song, x, y + 25, 180, 4);
      drawText(ctx, song.name, x, y + 240, {
        size: 24,
        width: 220,
        lines: 2,
        lineHeight: 29,
        weight: 500,
      });
      drawText(ctx, song.artist, x, y + 307, {
        size: 20,
        width: 220,
        lines: 1,
        color: "#d6c8e2",
      });
    } else {
      ctx.strokeStyle = "#ffffff35";
      ctx.setLineDash([5, 6]);
      ctx.strokeRect(x, y + 25, 180, 180);
      ctx.setLineDash([]);
      drawText(ctx, "Not in this import", x, y + 240, {
        size: 24,
        width: 220,
        lines: 1,
        color: "#d6c8e2",
      });
    }
  }
  await downloadCanvas(canvas, `my-apple-wrapped-yearbook-${data.year}.png`);
}
