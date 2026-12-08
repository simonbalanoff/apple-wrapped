import { drawText, loadArtwork, drawArtwork } from "./share-canvas.js";
import { buildListeningThread } from "./insights/listening-thread.js";
import { drawListeningThread } from "./thread-share.js";
import { drawTradingCardFinish } from "./trading-card-finish.js";
import { format } from "./slideshow/format.js";

const INK = "#faf7ff",
  MUTED = "#d6c8e2";
function line(ctx, y, x = 60, width = 880) {
  ctx.fillStyle = "#ffffff25";
  ctx.fillRect(x, y, width, 1);
}
function panel(ctx, x, y, width, height) {
  ctx.fillStyle = "#211b3180";
  ctx.strokeStyle = "#d7c7e540";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 12);
  ctx.fill();
  ctx.stroke();
}
function paint(ctx, data, side, images) {
  ctx.clearRect(0, 0, 1000, 1400);
  const background = ctx.createLinearGradient(0, 0, 1000, 1400);
  background.addColorStop(0, "#40314e");
  background.addColorStop(0.75, "#27243c");
  background.addColorStop(1, "#303c59");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1000, 1400);
  drawText(ctx, `Apple Wrapped${data.demo ? " · Sample" : ""}`, 60, 102, {
    size: 28,
    weight: 500,
    color: INK,
    width: 690,
    lines: 1,
  });
  panel(ctx, 800, 55, 140, 68);
  drawText(ctx, data.year, 820, 105, {
    size: 48,
    weight: 500,
    width: 110,
    lines: 1,
  });
  line(ctx, 146);
  drawText(ctx, "LISTENING COLLECTION", 60, 184, {
    size: 23,
    color: MUTED,
    lines: 1,
  });
  drawText(ctx, `${data.year} EDITION`, 755, 184, {
    size: 23,
    color: MUTED,
    width: 185,
    lines: 1,
  });
  if (side === "back") paintBack(ctx, data, images);
  else paintFront(ctx, data, images);
  drawTradingCardFinish(ctx, 1000, 1400);
}
function paintFront(ctx, data, images) {
  const songs = data.topSongs.filter((song) => song.name).slice(0, 3);
  if (songs.length) {
    panel(ctx, 60, 210, 880, 304);
    songs.forEach((song, i) =>
      drawArtwork(ctx, images[i], song, 74 + i * 288, 224, 276, 4),
    );
  }
  const artists = data.topArtists.filter((artist) => artist.name).slice(0, 5);
  if (artists.length) {
    drawText(ctx, "Your top artists", 60, 565, {
      size: 27,
      color: MUTED,
      lines: 1,
    });
    artists.forEach((artist, i) => {
      const y = 620 + i * 52;
      drawText(ctx, String(i + 1).padStart(2, "0"), 60, y, {
        size: 23,
        color: MUTED,
        width: 40,
        lines: 1,
      });
      drawText(ctx, artist.name, 110, y, {
        size: i === 0 ? 38 : 32,
        weight: i === 0 ? 500 : 400,
        width: 390,
        lines: 1,
      });
    });
  }
  if (songs[0]) {
    drawText(ctx, "Your top song", 550, 565, {
      size: 27,
      color: MUTED,
      width: 390,
      lines: 1,
    });
    const end = drawText(ctx, songs[0].name, 550, 620, {
      size: 36,
      weight: 500,
      width: 390,
      lines: 3,
      lineHeight: 44,
    });
    drawText(ctx, songs[0].artist, 550, end + 12, {
      size: 28,
      color: MUTED,
      width: 390,
      lines: 2,
    });
  }
  const thread = buildListeningThread(data);
  if (thread.eligible) drawListeningThread(ctx, thread, 60, 882, 880, 308);
  panel(ctx, 60, 1220, 880, 104);
  drawText(ctx, format(data.totals.minutes), 85, 1293, {
    size: 66,
    weight: 500,
    width: 450,
    lines: 1,
  });
  drawText(ctx, "minutes of music", 550, 1284, {
    size: 28,
    color: MUTED,
    width: 365,
    lines: 1,
  });
}
function paintBack(ctx, data, images) {
  const songs = data.topSongs.filter((song) => song.name).slice(0, 5);
  drawText(ctx, "On repeat.", 60, 270, { size: 70, weight: 500, lines: 1 });
  drawText(
    ctx,
    songs.length === 5 ? "Your top five songs." : "Your top songs.",
    60,
    314,
    { size: 28, color: MUTED, lines: 1 },
  );
  songs.forEach((song, i) => {
    const y = 365 + i * 164;
    drawText(ctx, String(i + 1).padStart(2, "0"), 60, y + 58, {
      size: 24,
      color: MUTED,
      width: 40,
      lines: 1,
    });
    drawArtwork(ctx, images[i], song, 115, y, 104, 8);
    const end = drawText(ctx, song.name, 250, y + 34, {
      size: 33,
      weight: 500,
      width: 550,
      lines: 2,
      lineHeight: 40,
    });
    drawText(ctx, song.artist, 250, end + 5, {
      size: 26,
      color: MUTED,
      width: 550,
      lines: 1,
    });
    if (Number.isFinite(song.plays)) {
      drawText(ctx, format(song.plays), 840, y + 45, {
        size: 32,
        width: 100,
        lines: 1,
      });
      drawText(ctx, "plays", 840, y + 80, {
        size: 23,
        color: MUTED,
        width: 100,
        lines: 1,
      });
    }
    line(ctx, y + 139);
  });
  drawText(ctx, "✧", 60, 1288, { size: 70, color: MUTED, lines: 1 });
  drawText(ctx, "A year that sounds like you.", 155, 1258, {
    size: 27,
    color: MUTED,
    width: 785,
    lines: 1,
  });
  drawText(ctx, `${data.year} · Personal collection`, 155, 1303, {
    size: 25,
    color: MUTED,
    width: 785,
    lines: 1,
  });
}

// Both the interactive card and every PNG use these exact pixels and typography.
export async function renderTradingCard(
  data,
  side = "front",
  { onFrame } = {},
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 1400;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Image export is unavailable.");
  paint(ctx, data, side, []);
  onFrame?.(canvas);
  const songs = data.topSongs
    .filter((song) => song.name)
    .slice(0, side === "back" ? 5 : 3);
  const images = await Promise.all(songs.map(loadArtwork));
  paint(ctx, data, side, images);
  onFrame?.(canvas);
  return canvas;
}
