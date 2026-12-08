// Package the local Chrome companion using Node only. No hosted service or
// external archiver is involved. This writes a standard deflated ZIP archive.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { deflateRawSync } from "node:zlib";
import { releaseConfiguration } from "./companion-release.mjs";
const root = new URL("../", import.meta.url);
const store = process.argv.includes("--store");
const localBuild = process.argv.includes("--local");
if (store && localBuild) throw Error("A store build cannot use --local.");
let configuredSiteUrl;
try {
  configuredSiteUrl = JSON.parse(
    await readFile(new URL("companion.config.json", root), "utf8"),
  ).siteUrl;
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const urlIndex = process.argv.indexOf("--site-url");
const siteUrl = localBuild
  ? null
  : urlIndex >= 0
    ? process.argv[urlIndex + 1]
    : process.env.APPLE_WRAPPED_SITE_URL || configuredSiteUrl;
if (urlIndex >= 0 && (!siteUrl || siteUrl.startsWith("--")))
  throw Error("--site-url requires a public HTTPS URL.");
if (store && !siteUrl)
  throw Error(
    "The public site is not configured. Use --site-url https://your-real-host/ once it is live.",
  );
const manifest = JSON.parse(
  await readFile(new URL("extension/manifest.json", root), "utf8"),
);
const release = siteUrl ? releaseConfiguration(siteUrl, manifest) : null;
const outputManifest = release?.manifest || manifest;
const icons = [
  ...Object.values(manifest.icons || {}),
  ...Object.values(manifest.action?.default_icon || {}),
];
const files = [
  ...new Set([
    "manifest.json",
    "config.js",
    "background.js",
    "import-service.js",
    "fast-data.js",
    "replay-model.js",
    "site-bridge.js",
    "replay-agent.js",
    "companion.html",
    "companion.css",
    "companion.js",
    "privacy.html",
    "privacy.css",
    ...icons,
  ]),
];
const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
};
const local = [],
  central = [];
let offset = 0;
for (const file of files) {
  const name = Buffer.from(file),
    raw =
      file === "manifest.json"
        ? Buffer.from(JSON.stringify(outputManifest, null, 2) + "\n")
        : file === "config.js" && release
          ? Buffer.from(release.config)
          : await readFile(new URL(`extension/${file}`, root)),
    compressed = deflateRawSync(raw),
    crc = crc32(raw);
  if (store) {
    const destination = new URL(
      `releases/chrome-store/extension/${file}`,
      root,
    );
    await mkdir(new URL(".", destination), { recursive: true });
    await writeFile(destination, raw);
  }
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(8, 8);
  header.writeUInt16LE(33, 12);
  header.writeUInt32LE(crc, 14);
  header.writeUInt32LE(compressed.length, 18);
  header.writeUInt32LE(raw.length, 22);
  header.writeUInt16LE(name.length, 26);
  const entry = Buffer.alloc(46);
  entry.writeUInt32LE(0x02014b50, 0);
  entry.writeUInt16LE(20, 4);
  entry.writeUInt16LE(20, 6);
  entry.writeUInt16LE(8, 10);
  entry.writeUInt16LE(33, 14);
  entry.writeUInt32LE(crc, 16);
  entry.writeUInt32LE(compressed.length, 20);
  entry.writeUInt32LE(raw.length, 24);
  entry.writeUInt16LE(name.length, 28);
  entry.writeUInt32LE(offset, 42);
  local.push(header, name, compressed);
  central.push(entry, name);
  offset += header.length + name.length + compressed.length;
}
const directory = Buffer.concat(central),
  end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(directory.length, 12);
end.writeUInt32LE(offset, 16);
await mkdir(new URL("site/public", root), { recursive: true });
await writeFile(
  new URL("site/public/apple-wrapped-companion.zip", root),
  Buffer.concat([...local, directory, end]),
);
for (const file of ["privacy.html", "privacy.css"]) {
  await writeFile(
    new URL(`site/public/${file}`, root),
    await readFile(new URL(`extension/${file}`, root)),
  );
}
if (store) {
  await writeFile(
    new URL("releases/chrome-store/apple-wrapped-companion.zip", root),
    Buffer.concat([...local, directory, end]),
  );
  await writeFile(
    new URL("releases/chrome-store/release.json", root),
    JSON.stringify(
      {
        version: outputManifest.version,
        siteUrl: release.siteUrl,
        privacyUrl: new URL("privacy.html", release.siteUrl).href,
        files,
        permissions: outputManifest.permissions,
        hostPermissions: outputManifest.host_permissions,
      },
      null,
      2,
    ) + "\n",
  );
}
console.log(
  `Packaged ${release ? "HTTPS" : "LOCAL DEVELOPMENT"} companion (${files.length} runtime files).${store ? " Store ZIP: releases/chrome-store/apple-wrapped-companion.zip" : ""}`,
);
if (!release)
  console.log(
    "Not for Chrome Web Store submission: set APPLE_WRAPPED_SITE_URL when deploying.",
  );
