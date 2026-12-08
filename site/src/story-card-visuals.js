import { drawText, drawArtwork, loadArtwork } from "./share-canvas.js";
import { MONTHS, format } from "./slideshow/format.js";

// The export uses the same values and calendar positions as its live chart.
export async function drawFactVisual(ctx, id, visual, data) {
  if (visual.decades?.length) {
    const rows = visual.decades,
      max = Math.max(1, ...rows.map((row) => row.value)),
      step = Math.min(70, 350 / rows.length);
    rows.forEach((row, i) => {
      const y = 650 + i * step;
      drawText(ctx, row.name, 72, y, {
        size: Math.min(27, step * 0.6),
        width: 150,
        lines: 1,
      });
      drawText(ctx, `${format(row.value)} plays`, 810, y, {
        size: Math.min(24, step * 0.6),
        width: 198,
        lines: 1,
        color: "#e0d5eb",
      });
      ctx.fillStyle = "#ffffff18";
      ctx.fillRect(250, y - 15, 520, 12);
      ctx.fillStyle = "#d9c9ed";
      ctx.fillRect(250, y - 15, (520 * row.value) / max, 12);
    });
    return true;
  }
  if (visual.eras?.length) {
    const images = await Promise.all(
      visual.eras.map((era) => loadArtwork(era.artist)),
    );
    visual.eras.forEach((era, i) => {
      const y = 630 + i * 62;
      drawArtwork(ctx, images[i], era.artist, 72, y, 46, 23);
      drawText(ctx, era.artist.name, 140, y + 31, {
        size: 25,
        width: 600,
        lines: 1,
        weight: 500,
      });
      drawText(
        ctx,
        era.start === era.end
          ? MONTHS[era.start - 1].slice(0, 3)
          : `${MONTHS[era.start - 1].slice(0, 3)}–${MONTHS[era.end - 1].slice(0, 3)}`,
        790,
        y + 31,
        { size: 23, width: 218, lines: 1, color: "#e0d5eb" },
      );
    });
    return true;
  }
  if (["volume-jump", "wide-month"].includes(id) && data) {
    const field = id === "wide-month" ? "artists" : "minutes";
    const max = Math.max(
      1,
      ...data.months
        .filter((m) => Number.isFinite(m[field]))
        .map((m) => m[field]),
    );
    for (let month = 1; month <= 12; month++) {
      const item = data.months.find((m) => m.month === month),
        x = 72 + (month - 1) * 78;
      if (Number.isFinite(item?.[field])) {
        const height = (item[field] / max) * 240;
        ctx.fillStyle = item[field] === max ? "#d5e6f8" : "#bed8ed77";
        ctx.fillRect(x, 940 - height, 50, height);
        drawText(ctx, format(item[field]), x - 4, 925 - height, {
          size: 17,
          width: 75,
          lines: 1,
          color: "#e0d5eb",
        });
      } else {
        ctx.fillStyle = "#ffffff40";
        ctx.fillRect(x, 940, 50, 1);
      }
      drawText(ctx, MONTHS[month - 1].slice(0, 3), x, 980, {
        size: 18,
        width: 70,
        lines: 1,
        color: "#e0d5eb",
      });
    }
    return true;
  }
  if (id === "song-artist" && visual.song && visual.artist) {
    const items = [visual.song, visual.artist],
      images = await Promise.all(items.map(loadArtwork));
    items.forEach((item, i) => {
      const x = 72 + i * 480;
      drawArtwork(ctx, images[i], item, x, 630, 230, i === 1 ? 115 : 10);
      drawText(ctx, i === 0 ? "Top song" : "Top artist", x, 905, {
        size: 23,
        width: 430,
        lines: 1,
        color: "#e0d5eb",
      });
      drawText(ctx, item.name, x, 950, {
        size: 29,
        width: 430,
        lines: 2,
        lineHeight: 35,
        weight: 500,
      });
    });
    return true;
  }
  if (id === "release-age" && visual.songs?.length) {
    const items = visual.songs.slice(0, 2),
      images = await Promise.all(items.map(loadArtwork));
    items.forEach((song, i) => {
      const x = 72 + i * 480;
      drawArtwork(ctx, images[i], song, x, 620, 230, 10);
      drawText(
        ctx,
        `${i === 0 ? "Oldest" : "Newest"} · ${song.releaseDate?.slice(0, 4) || ""}`,
        x,
        900,
        { size: 23, width: 430, lines: 1, color: "#e0d5eb" },
      );
      drawText(ctx, song.name, x, 945, {
        size: 29,
        width: 430,
        lines: 2,
        lineHeight: 35,
        weight: 500,
      });
    });
    return true;
  }
  return false;
}
