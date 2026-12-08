import {
  shareCanvas,
  drawText,
  loadArtwork,
  drawArtwork,
  downloadCanvas,
} from "./share-canvas.js";
import { buildListeningThread } from "./insights/listening-thread.js";
import { drawListeningThread } from "./thread-share.js";
import { drawTradingCardFinish } from "./trading-card-finish.js";
import { format } from "./slideshow/format.js";

export async function saveLineup(data, { side = "front" } = {}) {
  if (side === "both") {
    const [front, back] = await Promise.all([
      renderCard(data, "front"),
      renderCard(data, "back"),
    ]);
    const canvas = document.createElement("canvas");
    canvas.width = 2160;
    canvas.height = 1520;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Image export is unavailable.");
    ctx.fillStyle = "#211a36";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(front, 48, 60);
    ctx.drawImage(back, 1112, 60);
    await downloadCanvas(canvas, `my-apple-wrapped-${data.year}.png`);
    return;
  }
  const canvas = await renderCard(data, side);
  await downloadCanvas(canvas, `my-apple-wrapped-${data.year}-${side}.png`);
}

async function renderCard(data, side) {
  const { canvas, ctx } = shareCanvas(data.year, data.demo, "lineup");
  if (side === "back") {
    await drawCardBack(ctx, data);
  } else {
    drawText(ctx, "LISTENING COLLECTION · ANNUAL EDITION", 72, 168, {
      size: 18,
      color: "#dfd0ea",
      lines: 1,
    });
    drawText(ctx, "Your year, in music.", 72, 222, {
      size: 66,
      weight: 500,
      lines: 1,
    });
    const songs = data.topSongs.filter((s) => s.name).slice(0, 3);
    const thread = buildListeningThread(data);
    const images = await Promise.all(songs.map(loadArtwork));
    songs.forEach((song, i) =>
      drawArtwork(ctx, images[i], song, 72 + i * 292, 270, 272, 16),
    );
    const artists = data.topArtists.filter((a) => a.name).slice(0, 5);
    if (artists.length) {
      drawText(ctx, "YOUR TOP ARTISTS", 72, 585, {
        size: 22,
        color: "#cfc7dd",
      });
      artists.forEach((artist, i) => {
        drawText(ctx, String(i + 1).padStart(2, "0"), 72, 640 + i * 50, {
          size: 20,
          color: "#b7adc7",
        });
        drawText(ctx, artist.name, 116, 640 + i * 50, {
          size: i === 0 ? 40 : 30,
          width: 410,
          lines: 1,
          weight: i === 0 ? 500 : 400,
        });
      });
    }
    if (songs[0]) {
      drawText(ctx, "YOUR TOP SONG", 570, 585, { size: 22, color: "#cfc7dd" });
      const end = drawText(ctx, songs[0].name, 570, 640, {
        size: 38,
        width: 358,
        lines: 3,
        lineHeight: 48,
        weight: 500,
      });
      drawText(ctx, songs[0].artist, 570, end + 12, {
        size: 25,
        width: 358,
        lines: 2,
        color: "#cfc7dd",
      });
    }
    if (thread.eligible) {
      drawListeningThread(ctx, thread, 72, 865, 856, 299.6);
    }
    ctx.fillStyle = "#ffffff30";
    ctx.fillRect(72, 1200, 856, 1);
    drawText(ctx, format(data.totals.minutes), 72, 1280, {
      size: 80,
      width: 450,
      lines: 1,
      weight: 500,
    });
    drawText(ctx, "minutes of music", 570, 1270, {
      size: 30,
      width: 358,
      lines: 1,
      color: "#e0d7e9",
    });
  }
  drawTradingCardFinish(ctx, canvas.width, canvas.height);
  return canvas;
}

async function drawCardBack(ctx, data) {
  drawText(ctx, "LISTENING COLLECTION · ANNUAL EDITION", 72, 168, {
    size: 18,
    color: "#dfd0ea",
    lines: 1,
  });
  drawText(ctx, "On repeat.", 72, 244, { size: 66, weight: 500, lines: 1 });
  const songs = data.topSongs.filter((song) => song.name).slice(0, 5);
  const images = await Promise.all(songs.map(loadArtwork));
  songs.forEach((song, i) => {
    const y = 310 + i * 170;
    drawText(ctx, String(i + 1).padStart(2, "0"), 72, y + 48, {
      size: 22,
      color: "#cfc7dd",
      lines: 1,
    });
    drawArtwork(ctx, images[i], song, 120, y, 104, 8);
    const end = drawText(ctx, song.name, 236, y + 28, {
      size: 30,
      weight: 500,
      width: 550,
      lines: 2,
      lineHeight: 34,
    });
    drawText(ctx, song.artist, 236, end + 4, {
      size: 22,
      width: 550,
      lines: 1,
      color: "#cfc7dd",
    });
    if (Number.isFinite(song.plays)) {
      drawText(ctx, format(song.plays), 824, y + 38, {
        size: 30,
        width: 104,
        lines: 1,
        weight: 500,
      });
      drawText(ctx, "plays", 824, y + 70, {
        size: 18,
        color: "#cfc7dd",
        lines: 1,
      });
    }
    ctx.fillStyle = "#ffffff25";
    ctx.fillRect(72, y + 142, 856, 1);
  });
  drawText(ctx, `${data.year} · Personal collection`, 72, 1290, {
    size: 22,
    color: "#dfd0ea",
    lines: 1,
  });
}
