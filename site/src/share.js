import { downloadCanvas } from "./share-canvas.js";
import { renderTradingCard } from "./trading-card-renderer.js";
export async function saveLineup(data, { side = "front" } = {}) {
  if (side === "both") {
    const [front, back] = await Promise.all([
      renderTradingCard(data, "front"),
      renderTradingCard(data, "back"),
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
  } else {
    await downloadCanvas(
      await renderTradingCard(data, side),
      `my-apple-wrapped-${data.year}-${side}.png`,
    );
  }
}
