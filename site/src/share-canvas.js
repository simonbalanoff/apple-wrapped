import { presentationFor } from "./slideshow/presentation.js";
import { FONT_FAMILY } from "./typography.js";
import { safeArtwork } from "./artwork.js";
import { downloadFile } from "./library.js";
import { buildListeningThread } from "./insights/listening-thread.js";
import { drawListeningThread } from "./thread-canvas.js";

export function loadArtwork(item) {
  const src = safeArtwork(item?.artwork);
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    // A failed CORS request falls back to a monogram, keeping exports usable.
    image.crossOrigin = "anonymous";
    const finish = (result) => {
      clearTimeout(timer);
      image.onload = image.onerror = null;
      resolve(result);
    };
    const timer = setTimeout(() => finish(null), 1800);
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    image.src = src;
  });
}

export function drawArtwork(ctx, image, item, x, y, size, radius = 8) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, radius);
  ctx.clip();
  if (image) {
    const edge = Math.min(image.naturalWidth, image.naturalHeight);
    ctx.drawImage(
      image,
      (image.naturalWidth - edge) / 2,
      (image.naturalHeight - edge) / 2,
      edge,
      edge,
      x,
      y,
      size,
      size,
    );
  } else {
    const gradient = ctx.createLinearGradient(x, y, x + size, y + size);
    gradient.addColorStop(0, "#857499");
    gradient.addColorStop(1, "#415171");
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = `500 ${Math.round(size * 0.24)}px ${FONT_FAMILY}`;
    const initials = (item?.name || "♪")
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => Array.from(s)[0])
      .join("");
    ctx.fillText(initials, x + size / 2, y + size * 0.58);
  }
  ctx.restore();
}

// Bounded lines, including long unbroken names. Always mark omitted text.
export function drawText(
  ctx,
  text,
  x,
  y,
  {
    size = 32,
    width = 920,
    lines = 2,
    lineHeight = size * 1.3,
    weight = 400,
    color = "#fff",
  } = {},
) {
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
  let remaining = Array.from(String(text || "").slice(0, 2000)),
    used = 0;
  while (remaining.length && used < lines) {
    let end = 0;
    while (
      end < remaining.length &&
      ctx.measureText(remaining.slice(0, end + 1).join("")).width <= width
    )
      end++;
    end = Math.max(1, end);
    if (end < remaining.length && used < lines - 1) {
      const space = remaining.slice(0, end).lastIndexOf(" ");
      if (space > 0) end = space;
    }
    let line = remaining.splice(0, end).join("").trim();
    while (remaining[0] === " ") remaining.shift();
    if (used === lines - 1 && remaining.length) {
      while (line.length && ctx.measureText(line + "…").width > width)
        line = Array.from(line).slice(0, -1).join("");
      line += "…";
    }
    ctx.fillText(line, x, y + used * lineHeight);
    used++;
  }
  return y + used * lineHeight;
}

export function shareCanvas(
  year,
  demo = false,
  variant = "story",
  { data } = {},
) {
  const canvas = document.createElement("canvas");
  canvas.width = variant === "lineup" ? 1000 : 1080;
  canvas.height = variant === "lineup" ? 1400 : 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Image export is unavailable.");
  const background = ctx.createLinearGradient(
    0,
    0,
    canvas.width,
    canvas.height,
  );
  const palette = presentationFor(variant).palette;
  const colors =
    palette === "blue"
      ? ["#344a70", "#25334b", "#263c58"]
      : palette === "teal"
        ? ["#39574e", "#263c3b", "#263e46"]
        : ["#51405f", "#302740", "#2e3b58"];
  background.addColorStop(0, colors[0]);
  background.addColorStop(0.6, colors[1]);
  background.addColorStop(1, colors[2]);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (data) {
    const thread = buildListeningThread(data);
    if (thread.eligible) {
      ctx.save();
      ctx.globalAlpha = 0.07;
      drawListeningThread(ctx, thread, 72, 880, 936, 328);
      ctx.restore();
    }
  }
  drawText(ctx, `Apple Wrapped · ${year}`, 72, 86, {
    size: 25,
    color: "#e1d8ed",
  });
  ctx.fillStyle = "#ffffff25";
  ctx.fillRect(72, 122, canvas.width - 144, 1);
  drawText(
    ctx,
    demo
      ? "SAMPLE DATA · Fictional listening year"
      : "Your listening. Your year.",
    72,
    canvas.height - 60,
    { size: 22, color: "#cfc7dd" },
  );
  return { canvas, ctx };
}

export async function downloadCanvas(canvas, filename) {
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw Error("Could not create the image.");
  downloadFile(blob, "image/png", filename);
}
