import {
  shareCanvas,
  drawText,
  loadArtwork,
  drawArtwork,
  downloadCanvas,
} from "./share-canvas.js";
import { streakGrid } from "./insights/streak.js";
import { format } from "./slideshow/format.js";
import { drawFactVisual } from "./story-card-visuals.js";

export async function saveStoryCard({
  year,
  title,
  body,
  metrics = [],
  demo = false,
  filename = "story",
  visual = {},
  data,
}) {
  const { canvas, ctx } = shareCanvas(year, demo, filename, { data });
  const end = drawText(ctx, title, 72, 235, {
    size: 68,
    weight: 500,
    lines: 3,
    lineHeight: 78,
  });
  drawText(ctx, body, 72, Math.max(420, end + 24), {
    size: 30,
    lines: 3,
    lineHeight: 42,
    color: "#e2d9e9",
  });
  if (await drawFactVisual(ctx, filename, visual, data)) {
    // The chart occupies the shared visual area above the supporting metrics.
  } else if (filename === "showdown" && visual.songs?.length >= 2) {
    const songs = visual.songs.slice(0, 2),
      images = await Promise.all(songs.map(loadArtwork));
    const max = Math.max(1, ...songs.map((s) => s.plays || 0));
    songs.forEach((song, i) => {
      const y = 650 + i * 180;
      drawArtwork(ctx, images[i], song, 72, y, 92);
      drawText(ctx, song.name, 190, y + 29, {
        size: 28,
        width: 640,
        lines: 2,
        lineHeight: 34,
        weight: 500,
      });
      drawText(ctx, song.artist, 190, y + 105, {
        size: 22,
        width: 620,
        lines: 1,
        color: "#cfc7dd",
      });
      drawText(ctx, format(song.plays), 860, y + 48, {
        size: 46,
        width: 148,
        lines: 1,
        weight: 500,
      });
      drawText(ctx, "plays", 860, y + 79, { size: 20, color: "#cfc7dd" });
      ctx.fillStyle = "#ffffff12";
      ctx.fillRect(190, y + 130, 818, 8);
      ctx.fillStyle = i === 0 ? "#f0cee2" : "#bdc7e8";
      ctx.fillRect(190, y + 130, (818 * (song.plays || 0)) / max, 8);
    });
  } else if (
    filename === "streak-story" &&
    streakGrid(visual.streak?.days).drawable
  ) {
    const { count, columns, rows } = streakGrid(visual.streak.days);
    const cell = Math.min(936 / columns, 310 / rows),
      radius = Math.min(13, cell * 0.3);
    const left = 72 + (936 - columns * cell) / 2;
    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      ctx.arc(
        left + ((i % columns) + 0.5) * cell,
        640 + (Math.floor(i / columns) + 0.5) * cell,
        radius,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = "#e6d4f4";
      ctx.fill();
    }
  } else {
    const items = visual.artist
      ? [visual.artist]
      : visual.song
        ? [visual.song]
        : (visual.songs || []).slice(0, 4);
    const images = await Promise.all(items.map(loadArtwork));
    if (items.length === 1) {
      drawArtwork(
        ctx,
        images[0],
        items[0],
        72,
        640,
        280,
        visual.artist ? 140 : 8,
      );
      drawText(ctx, items[0].name, 400, 740, {
        size: 42,
        width: 608,
        lines: 3,
        weight: 500,
      });
    } else if (items.length) {
      const size = Math.min(
        296,
        (936 - (items.length - 1) * 24) / items.length,
      );
      items.forEach((item, i) =>
        drawArtwork(ctx, images[i], item, 72 + i * (size + 24), 640, size),
      );
    } else if (metrics[0]) {
      drawText(ctx, metrics[0].value, 72, 830, {
        size: 148,
        width: 936,
        lines: 1,
        weight: 500,
        color: "#ead8f3",
      });
      drawText(ctx, metrics[0].label, 72, 900, {
        size: 30,
        width: 900,
        lines: 2,
        color: "#d7cfe0",
      });
    }
  }
  metrics.slice(0, 3).forEach((metric, i) => {
    const x = 72 + i * 320;
    ctx.fillStyle = "#ffffff30";
    ctx.fillRect(x, 1050, 288, 1);
    drawText(ctx, metric.value, x, 1120, {
      size: 48,
      width: 288,
      lines: 1,
      weight: 500,
    });
    drawText(ctx, metric.label, x, 1165, {
      size: 23,
      width: 280,
      lines: 3,
      lineHeight: 30,
      color: "#d7cfe0",
    });
  });
  await downloadCanvas(
    canvas,
    `apple-wrapped-${year}-${filename}${demo ? "-sample" : ""}.png`,
  );
}
