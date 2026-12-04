export async function saveLineup(data) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image export is unavailable in this browser.");
  const background = ctx.createLinearGradient(0, 0, 1080, 1350);
  background.addColorStop(0, "#c3a0a1");
  background.addColorStop(0.45, "#aa7d8d");
  background.addColorStop(1, "#596383");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1080, 1350);
  const glow = ctx.createRadialGradient(100, 0, 0, 100, 0, 1100);
  glow.addColorStop(0, "#f5d3b960");
  glow.addColorStop(1, "#f5d3b900");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = "#ffffffdd";
  ctx.textAlign = "center";
  ctx.font = "400 26px Helvetica, Arial, sans-serif";
  ctx.fillText("Your Apple Wrapped", 540, 95);
  ctx.fillStyle = "#ffffffaa";
  ctx.font = "500 200px Helvetica, Arial, sans-serif";
  ctx.fillText(String(data.year), 540, 305);
  ctx.fillStyle = "#fff";
  ctx.font = "500 62px Helvetica, Arial, sans-serif";
  ctx.fillText("Your year. On repeat.", 540, 410);
  let y = 550;
  for (const [index, artist] of data.topArtists
    .filter((item) => item.name)
    .slice(0, 7)
    .entries()) {
    let size = index === 0 ? 58 : 36;
    do {
      ctx.font = `400 ${size}px Helvetica, Arial, sans-serif`;
      if (ctx.measureText(artist.name).width <= 900) break;
      size -= 2;
    } while (size > 18);
    ctx.fillStyle = index === 0 ? "#fff" : "#ffffffd9";
    ctx.fillText(artist.name, 540, y);
    y += index === 0 ? 105 : 82;
  }
  ctx.fillStyle = "#ffffffb8";
  ctx.font = "400 24px Helvetica, Arial, sans-serif";
  ctx.fillText(
    `${new Intl.NumberFormat("en-US").format(data.totals.minutes)} minutes of your year in music`,
    540,
    1230,
  );
  ctx.font = "400 22px Helvetica, Arial, sans-serif";
  ctx.fillText(
    data.demo ? "Apple Wrapped · SAMPLE DATA" : "Apple Wrapped",
    540,
    1300,
  );
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("Could not create the image. Please try again.");
  const url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = `my-apple-wrapped-${data.year}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
