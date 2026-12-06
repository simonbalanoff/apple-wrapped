import { MONTHS } from "./slideshow/format.js";
function lines(ctx, text, x, y, width, size, max = 2) {
  ctx.font = `400 ${size}px Helvetica, Arial, sans-serif`;
  const words = String(text || "").split(/\s+/);
  let line = "",
    row = 0;
  for (let i = 0; i < words.length; i++) {
    const next = line ? line + " " + words[i] : words[i];
    if (ctx.measureText(next).width > width && line) {
      ctx.fillText(line, x, y + row * size * 1.2);
      line = words[i];
      row++;
      if (row >= max - 1) {
        line = [words[i], ...words.slice(i + 1)].join(" ");
        break;
      }
    } else line = next;
  }
  while (ctx.measureText(line).width > width && line.length)
    line = line.slice(0, -2);
  ctx.fillText(line, x, y + row * size * 1.2);
}
export async function saveYearbook(data, months) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Image export unavailable");
  const background = ctx.createLinearGradient(0, 0, 1080, 1350);
  background.addColorStop(0, "#b8b6d4");
  background.addColorStop(0.5, "#8983a9");
  background.addColorStop(1, "#4d6485");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "left";
  ctx.font = "400 26px Helvetica, Arial, sans-serif";
  ctx.fillText(`Apple Wrapped · ${data.year}`, 60, 85);
  ctx.font = "500 68px Helvetica, Arial, sans-serif";
  ctx.fillText("Your year in songs.", 60, 185);
  for (const [index, { month, song }] of months.slice(0, 12).entries()) {
    const x = 60 + (index % 3) * 335,
      y = 255 + Math.floor(index / 3) * 235;
    ctx.fillStyle = "#ffffff14";
    ctx.fillRect(x, y, 290, 205);
    ctx.fillStyle = "#ffffffb0";
    ctx.font = "400 22px Helvetica, Arial, sans-serif";
    ctx.fillText(MONTHS[month - 1], x + 20, y + 35);
    ctx.fillStyle = "#fff";
    lines(ctx, song.name, x + 20, y + 85, 250, 27);
    ctx.fillStyle = "#ffffffb0";
    lines(ctx, song.artist, x + 20, y + 160, 250, 20, 1);
  }
  ctx.fillStyle = "#ffffffc0";
  ctx.font = "400 22px Helvetica, Arial, sans-serif";
  ctx.fillText(
    `${months.length} returned monthly favorites${data.demo ? " · SAMPLE DATA" : ""}`,
    60,
    1265,
  );
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw Error("Could not create image");
  const url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = `my-apple-wrapped-yearbook-${data.year}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
