import {
  shareCanvas,
  drawText,
  loadArtwork,
  drawArtwork,
  downloadCanvas,
} from "./share-canvas.js";
import { buildListeningThread } from "./insights/listening-thread.js";
import { drawListeningThread } from "./thread-share.js";
import { format } from "./slideshow/format.js";

export async function saveLineup(data) {
  const { canvas, ctx } = shareCanvas(data.year, data.demo, "lineup");
  drawText(ctx, "Your year. On repeat.", 72, 225, {
    size: 66,
    weight: 500,
    lines: 1,
  });
  const songs = data.topSongs.filter((s) => s.name).slice(0, 3);
  const thread = buildListeningThread(data);
  if (thread.eligible) {
    drawListeningThread(ctx, thread, 72, 270, 936, 300);
    drawText(ctx, "YOUR LISTENING THREAD", 72, 600, {
      size: 20,
      color: "#cfc7dd",
    });
  } else {
    const images = await Promise.all(songs.map(loadArtwork));
    songs.forEach((song, i) =>
      drawArtwork(ctx, images[i], song, 72 + i * 320, 290, 296, 3),
    );
  }
  const artists = data.topArtists.filter((a) => a.name).slice(0, 5);
  if (artists.length) {
    drawText(ctx, "YOUR TOP ARTISTS", 72, 665, { size: 22, color: "#cfc7dd" });
    artists.forEach((artist, i) => {
      drawText(ctx, String(i + 1).padStart(2, "0"), 72, 735 + i * 64, {
        size: 20,
        color: "#b7adc7",
      });
      drawText(ctx, artist.name, 116, 735 + i * 64, {
        size: i === 0 ? 40 : 30,
        width: 425,
        lines: 1,
        weight: i === 0 ? 500 : 400,
      });
    });
  }
  if (songs[0]) {
    drawText(ctx, "YOUR TOP SONG", 620, 665, { size: 22, color: "#cfc7dd" });
    const end = drawText(ctx, songs[0].name, 620, 735, {
      size: 38,
      width: 388,
      lines: 3,
      lineHeight: 48,
      weight: 500,
    });
    drawText(ctx, songs[0].artist, 620, end + 12, {
      size: 25,
      width: 388,
      lines: 2,
      color: "#cfc7dd",
    });
  }
  ctx.fillStyle = "#ffffff30";
  ctx.fillRect(72, 1080, 936, 1);
  drawText(ctx, format(data.totals.minutes), 72, 1180, {
    size: 80,
    width: 550,
    lines: 1,
    weight: 500,
  });
  drawText(ctx, "minutes of music", 620, 1170, {
    size: 30,
    width: 388,
    lines: 1,
    color: "#e0d7e9",
  });
  await downloadCanvas(canvas, `my-apple-wrapped-${data.year}.png`);
}
