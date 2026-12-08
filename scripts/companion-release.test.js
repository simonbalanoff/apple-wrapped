import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { releaseConfiguration } from "./companion-release.mjs";
const manifest = JSON.parse(
  await readFile(new URL("../extension/manifest.json", import.meta.url)),
);
test("store builds reject local, insecure, ambiguous, or credential-bearing URLs", () => {
  for (const url of [
    "",
    "http://example.com",
    "https://localhost",
    "https://127.0.0.1",
    "https://[::1]",
    "https://host.local",
    "https://me:secret@example.com",
    "https://example.com/?token=secret",
    "https://example.com/#test",
    "https://example.com:3000",
    "https://*.example.com",
    "https://example.com/a%2fb",
  ]) {
    assert.throws(() => releaseConfiguration(url, manifest), undefined, url);
  }
});
test("store configuration binds manifest and runtime to the same HTTPS path", async () => {
  const output = releaseConfiguration(
    "https://example.com/apple-wrapped",
    manifest,
  );
  assert.equal(output.siteUrl, "https://example.com/apple-wrapped/");
  assert.deepEqual(output.manifest.host_permissions, [
    "https://music.apple.com/*",
    "https://example.com/apple-wrapped/*",
  ]);
  assert.deepEqual(output.manifest.content_scripts[0].matches, [
    "https://example.com/apple-wrapped/*",
  ]);
  assert.doesNotMatch(JSON.stringify(output), /localhost/);
  const config = await import(
    `data:text/javascript,${encodeURIComponent(output.config)}`
  );
  assert.equal(config.isSiteUrl("https://example.com/apple-wrapped/"), true);
  assert.equal(
    config.isSiteUrl("https://example.com/apple-wrapped-other/"),
    false,
  );
  assert.equal(config.isSiteUrl("https://evil.test/apple-wrapped/"), false);
  assert.equal(config.isReplayUrl("https://music.apple.com/us/replay"), true);
  assert.equal(config.isReplayUrl("https://music.apple.com/us/browse"), false);
  assert.equal(
    manifest.host_permissions.includes("http://localhost:3000/*"),
    true,
  );
});

test("release CLI creates a runtime-only ZIP and refuses an unconfigured store build", async () => {
  const { mkdtemp, cp, mkdir, rm, writeFile } =
    await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { execFileSync } = await import("node:child_process");
  const { inflateRawSync } = await import("node:zlib");
  const temp = await mkdtemp(join(tmpdir(), "apple-wrapped-release-"));
  try {
    await mkdir(join(temp, "scripts"));
    for (const file of ["build-product.mjs", "companion-release.mjs"])
      await cp(new URL(file, import.meta.url), join(temp, "scripts", file));
    await cp(
      new URL("../extension", import.meta.url),
      join(temp, "extension"),
      { recursive: true },
    );
    const script = join(temp, "scripts/build-product.mjs");
    const env = { ...process.env };
    delete env.APPLE_WRAPPED_SITE_URL;
    assert.throws(
      () =>
        execFileSync(process.execPath, [script, "--store"], {
          env,
          stdio: "pipe",
        }),
      /public site is not configured/,
    );
    execFileSync(
      process.execPath,
      [script, "--store", "--site-url", "https://example.com/apple-wrapped/"],
      { env },
    );
    const zip = await readFile(
      join(temp, "releases/chrome-store/apple-wrapped-companion.zip"),
    );
    const entries = new Map();
    let offset = 0;
    while (zip.readUInt32LE(offset) === 0x04034b50) {
      const compressed = zip.readUInt32LE(offset + 18),
        nameLength = zip.readUInt16LE(offset + 26),
        extraLength = zip.readUInt16LE(offset + 28);
      const name = zip
        .subarray(offset + 30, offset + 30 + nameLength)
        .toString();
      const start = offset + 30 + nameLength + extraLength;
      entries.set(
        name,
        inflateRawSync(zip.subarray(start, start + compressed)),
      );
      offset = start + compressed;
    }
    assert.equal(entries.size, 17);
    const packed = JSON.parse(entries.get("manifest.json"));
    assert.equal(packed.manifest_version, 3);
    assert.equal(packed.homepage_url, "https://example.com/apple-wrapped/");
    assert.deepEqual(packed.permissions, ["scripting", "storage", "cookies"]);
    assert.ok(entries.has("privacy.html"));
    assert.ok(
      [...entries.keys()].every(
        (name) => !/test|node_modules|^extension\//.test(name),
      ),
    );
    assert.doesNotMatch(
      [...entries.values()].map((value) => value.toString()).join(""),
      /localhost:3000/,
    );
    assert.deepEqual(
      await readFile(join(temp, "site/public/apple-wrapped-companion.zip")),
      zip,
    );
    assert.deepEqual(
      await readFile(join(temp, "releases/chrome-store/extension/config.js")),
      entries.get("config.js"),
    );
    await writeFile(
      join(temp, "companion.config.json"),
      JSON.stringify({ siteUrl: "https://apple-wrapped-eight.vercel.app/" }),
    );
    execFileSync(process.execPath, [script, "--store"], { env });
    const configured = JSON.parse(
      await readFile(
        join(temp, "releases/chrome-store/extension/manifest.json"),
      ),
    );
    assert.equal(
      configured.homepage_url,
      "https://apple-wrapped-eight.vercel.app/",
    );
    assert.deepEqual(configured.content_scripts[0].matches, [
      "https://apple-wrapped-eight.vercel.app/*",
    ]);
    execFileSync(process.execPath, [script, "--local"], { env });
    const localZip = await readFile(
      join(temp, "site/public/apple-wrapped-companion.zip"),
    );
    const nameLength = localZip.readUInt16LE(26),
      start = 30 + nameLength;
    const localManifest = JSON.parse(
      inflateRawSync(
        localZip.subarray(start, start + localZip.readUInt32LE(18)),
      ),
    );
    assert.ok(
      localManifest.host_permissions.includes("http://localhost:3000/*"),
    );
    assert.throws(
      () =>
        execFileSync(process.execPath, [script, "--store", "--local"], {
          env,
          stdio: "pipe",
        }),
      /cannot use --local/,
    );
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});
