import { downloadFile } from "./library.js";

export async function saveStoryCard({
  year,
  title,
  body,
  metrics = [],
  demo = false,
  filename = "story",
}) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Image export is unavailable.");
  const gradient = ctx.createLinearGradient(0, 0, 1080, 1350);
  gradient.addColorStop(0, "#8756d9");
  gradient.addColorStop(0.5, "#8f32a7");
  gradient.addColorStop(1, "#214b94");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.font = "400 28px Helvetica, Arial, sans-serif";
  ctx.fillText(
    `Apple Wrapped · ${year}${demo ? " · SAMPLE DATA" : ""}`,
    80,
    100,
  );
  let y = 250;
  const wrap = (value, size, lineHeight, maxLines) => {
    ctx.font = `500 ${size}px Helvetica, Arial, sans-serif`;
    // Segment long words too so unusually long song/artist names cannot clip.
    const chars = Array.from(String(value));
    let line = "",
      lines = 0;
    for (const char of chars) {
      if (ctx.measureText(line + char).width > 920 && line) {
        ctx.fillText(line.trim(), 80, y);
        y += lineHeight;
        line = "";
        lines++;
        if (lines >= maxLines - 1) break;
      }
      line += char;
    }
    if (line) {
      ctx.fillText(line.trim(), 80, y);
      y += lineHeight;
    }
  };
  wrap(title, 70, 80, 4);
  y += 35;
  wrap(body, 34, 48, 5);
  y = Math.max(850, y + 45);
  for (const m of metrics.slice(0, 3)) {
    ctx.font = "500 48px Helvetica, Arial, sans-serif";
    ctx.fillText(String(m.value).slice(0, 30), 80, y);
    ctx.font = "400 25px Helvetica, Arial, sans-serif";
    ctx.fillText(String(m.label).slice(0, 65), 80, y + 38);
    y += 110;
  }
  ctx.font = "400 23px Helvetica, Arial, sans-serif";
  ctx.fillText("Your listening. Your year.", 80, 1280);
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw Error("Could not create the image.");
  downloadFile(
    blob,
    "image/png",
    `apple-wrapped-${year}-${filename}${demo ? "-sample" : ""}.png`,
  );
}
