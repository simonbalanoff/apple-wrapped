import {
  shareCanvas,
  drawText,
  loadArtwork,
  drawArtwork,
  downloadCanvas,
} from "./share-canvas.js";
import { format, MONTHS } from "./slideshow/format.js";

const RANKINGS = {
  songs: ["topSongs", "plays", "song"],
  artists: ["topArtists", "minutes", "artists"],
  albums: ["topAlbums", "minutes", "albums"],
  genres: ["topGenres", "minutes", "genres"],
  playlists: ["playlists", "minutes", "playlists"],
};
const filename = (data, name) =>
  `apple-wrapped-${data.year}-${name}${data.demo ? "-sample" : ""}.png`;
const metricFor = (item, preferred) =>
  [preferred, "plays", "minutes"].find((key) => Number.isFinite(item[key]));

async function saveRanking(data, slide) {
  const [field, preferredMetric, variant] = RANKINGS[slide.category];
  const items = data[field].filter((item) => item?.name).slice(0, 5);
  const images = await Promise.all(items.map(loadArtwork));
  const { canvas, ctx } = shareCanvas(data.year, data.demo, variant, { data });
  drawText(ctx, slide.label, 72, 230, { size: 64, lines: 2, weight: 500 });
  const hasArt = slide.category !== "genres";
  items.forEach((item, index) => {
    const featured = index === 0;
    const y = featured ? 330 : 660 + (index - 1) * 140;
    const textX = featured ? (hasArt ? 386 : 72) : hasArt ? 220 : 140;
    const metric = metricFor(item, preferredMetric);
    if (featured) {
      drawText(ctx, "YOUR NUMBER ONE", textX, y + 8, {
        size: 21,
        color: "#d7e4f8",
        width: 622,
        lines: 1,
      });
      if (hasArt)
        drawArtwork(
          ctx,
          images[index],
          item,
          72,
          y,
          270,
          slide.category === "artists" ? 135 : 12,
        );
    } else {
      drawText(ctx, String(index + 1).padStart(2, "0"), 72, y + 40, {
        size: 25,
        width: 50,
        lines: 1,
        color: "#cbdfff",
      });
      if (hasArt)
        drawArtwork(
          ctx,
          images[index],
          item,
          126,
          y,
          76,
          slide.category === "artists" ? 38 : 8,
        );
    }
    const end = drawText(ctx, item.name, textX, y + (featured ? 65 : 26), {
      size: featured ? 42 : 30,
      width: featured ? 622 : 590,
      lines: 2,
      lineHeight: featured ? 49 : 36,
      weight: 500,
    });
    if (item.artist)
      drawText(
        ctx,
        item.artist,
        textX,
        featured ? end + 10 : Math.min(end + 6, y + 98),
        {
          size: featured ? 28 : 24,
          width: featured ? 622 : 590,
          lines: 1,
          color: "#d1d7e8",
        },
      );
    if (metric) {
      const x = featured ? textX : 850;
      const baseline = featured ? y + 238 : y + 35;
      drawText(ctx, format(item[metric]), x, baseline, {
        size: featured ? 46 : 31,
        width: featured ? 360 : 158,
        lines: 1,
        weight: 500,
      });
      drawText(
        ctx,
        metric,
        featured
          ? x + Math.min(360, ctx.measureText(format(item[metric])).width) + 12
          : x,
        featured ? baseline : baseline + 32,
        { size: 22, width: 158, lines: 1, color: "#d1d7e8" },
      );
    }
    if (!featured) {
      ctx.fillStyle = "#ffffff18";
      ctx.fillRect(126, y + 111, 882, 1);
    }
  });
  await downloadCanvas(canvas, filename(data, `top-${slide.category}`));
}

async function saveOpening(data) {
  const { canvas, ctx } = shareCanvas(data.year, data.demo, "opening", {
    data,
  });
  drawText(ctx, "A year that sounds like you.", 72, 235, {
    size: 72,
    weight: 500,
    lines: 2,
    lineHeight: 82,
  });
  const songs = data.topSongs.filter((song) => song?.name).slice(0, 5);
  const images = await Promise.all(songs.map(loadArtwork));
  const slots = [0, -1, 1, -2, 2];
  [...songs.keys()].reverse().forEach((i) => {
    const slot = slots[i],
      size = i === 0 ? 340 : 290;
    ctx.save();
    ctx.translate(540 + slot * 140, 730 + Math.abs(slot) * 25);
    ctx.rotate(slot * 0.09);
    drawArtwork(ctx, images[i], songs[i], -size / 2, -size / 2, size, 12);
    ctx.restore();
  });
  if (songs[0]) {
    drawText(ctx, "Your number one", 72, 1020, {
      size: 25,
      color: "#ded4eb",
      lines: 1,
    });
    const end = drawText(ctx, songs[0].name, 72, 1082, {
      size: 44,
      weight: 500,
      lines: 2,
      lineHeight: 50,
    });
    drawText(ctx, songs[0].artist, 72, end + 12, {
      size: 28,
      color: "#ded4eb",
      lines: 1,
    });
  }
  await downloadCanvas(canvas, filename(data, "opening"));
}
async function saveMinutes(data) {
  const { canvas, ctx } = shareCanvas(data.year, data.demo, "minutes", {
    data,
  });
  drawText(ctx, "Your listening time.", 72, 235, {
    size: 68,
    weight: 500,
    lines: 2,
  });
  drawText(ctx, format(data.totals.minutes), 72, 700, {
    size: 190,
    weight: 500,
    lines: 1,
    color: "#eadcf8",
  });
  drawText(ctx, "minutes of listening.", 72, 780, { size: 44, lines: 1 });
  ["songs", "artists", "albums"]
    .filter((key) => Number.isFinite(data.totals[key]))
    .forEach((key, i) => {
      const x = 72 + i * 320;
      ctx.fillStyle = "#ffffff25";
      ctx.fillRect(x, 1010, 288, 1);
      drawText(ctx, format(data.totals[key]), x, 1090, {
        size: 54,
        width: 288,
        lines: 1,
        weight: 500,
      });
      drawText(ctx, `unique ${key}`, x, 1140, {
        size: 25,
        width: 288,
        lines: 1,
        color: "#ded4eb",
      });
    });
  await downloadCanvas(canvas, filename(data, "minutes"));
}
export async function saveMonthStory(data, selected) {
  const month = data.months.find((item) => item.month === selected);
  if (!month) throw Error("This month is not in the imported Replay.");
  const { canvas, ctx } = shareCanvas(data.year, data.demo, "chapters", {
    data,
  });
  drawText(ctx, `${MONTHS[selected - 1]}, in music.`, 72, 235, {
    size: 64,
    weight: 500,
    lines: 2,
  });
  drawText(ctx, format(month.minutes), 72, 470, {
    size: 148,
    weight: 500,
    lines: 1,
  });
  drawText(ctx, "minutes this month", 72, 535, {
    size: 32,
    lines: 1,
    color: "#ded4eb",
  });
  if (month.topArtist?.name) {
    drawArtwork(
      ctx,
      await loadArtwork(month.topArtist),
      month.topArtist,
      72,
      650,
      210,
      105,
    );
    drawText(ctx, "Top artist", 322, 680, {
      size: 24,
      lines: 1,
      color: "#ded4eb",
    });
    drawText(ctx, month.topArtist.name, 322, 746, {
      size: 42,
      width: 686,
      lines: 3,
      weight: 500,
      lineHeight: 50,
    });
  }
  const max = Math.max(
    1,
    ...data.months
      .filter((m) => Number.isFinite(m.minutes))
      .map((m) => m.minutes),
  );
  for (let i = 1; i <= 12; i++) {
    const item = data.months.find((m) => m.month === i),
      x = 72 + (i - 1) * 78;
    if (Number.isFinite(item?.minutes)) {
      const height = (item.minutes / max) * 170;
      ctx.fillStyle = i === selected ? "#dfdaf8" : "#b7cbe15c";
      ctx.fillRect(x, 1155 - height, 50, height);
    } else {
      ctx.fillStyle = "#d1c5dd55";
      ctx.fillRect(x, 1155, 50, 1);
    }
    drawText(ctx, MONTHS[i - 1].slice(0, 3), x, 1195, {
      size: 18,
      width: 70,
      lines: 1,
      color: "#ded4eb",
    });
  }
  await downloadCanvas(canvas, filename(data, `month-${selected}`));
}
// A page's registered action wins, so interactive pages can export their selection.
export function storyDownload(data, slide) {
  if (!slide) return null;
  let run;
  if (RANKINGS[slide.category]) run = () => saveRanking(data, slide);
  else if (slide.id === "opening") run = () => saveOpening(data);
  else if (slide.id === "minutes") run = () => saveMinutes(data);
  else if (slide.id === "chapters") {
    const peak = data.months
      .filter((m) => Number.isFinite(m.minutes))
      .sort((a, b) => b.minutes - a.minutes)[0];
    if (peak) run = () => saveMonthStory(data, peak.month);
  }
  return run ? { label: "Download story", detail: "PNG image", run } : null;
}
