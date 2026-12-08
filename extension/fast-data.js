// Injected into Apple's page. Keep helpers inside this function; never return
// session credentials, request headers, or the commerce iframe's query string.
export async function collectReplayData(sessionToken = null, options = {}) {
  const started = performance.now();
  const page = new URL(location.href);
  if (
    page.origin !== "https://replay.music.apple.com" &&
    !(
      page.origin === "https://music.apple.com" &&
      /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?replay(?:\/|$)/i.test(page.pathname)
    )
  )
    throw new Error("Open Apple Music Replay first.");
  const sensitive =
    /token|authorization|cookie|password|secret|credential|dsid|account|email/i;
  const scrub = (
    value,
    depth = 0,
    seen = new WeakSet(),
    budget = { nodes: 0 },
  ) => {
    if (++budget.nodes > 30000) return "[node limit]";
    if (depth > 14) return "[depth limit]";
    if (typeof value === "string") {
      let text = value;
      if (sessionToken)
        text = text.split(sessionToken).join("[redacted session]");
      return text
        .replace(
          /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g,
          "[redacted JWT]",
        )
        .replace(
          /([?&](?:[^=&\s]*(?:token|signature|credential)[^=&\s]*)=)[^&\s"<>]+/gi,
          "$1[redacted]",
        )
        .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted email]");
    }
    if (!value || typeof value !== "object") return value;
    if (value === window || value === document || value.nodeType)
      return "[DOM object omitted]";
    if (seen.has(value)) return "[repeated object]";
    seen.add(value);
    if (Array.isArray(value))
      return value
        .slice(0, 1000)
        .map((item) => scrub(item, depth + 1, seen, budget));
    const clean = Object.create(null);
    for (const [key, descriptor] of Object.entries(
      Object.getOwnPropertyDescriptors(value),
    ).slice(0, 300)) {
      if (!("value" in descriptor) || typeof descriptor.value === "function")
        continue;
      clean[key] = sensitive.test(key)
        ? "[redacted]"
        : scrub(descriptor.value, depth + 1, seen, budget);
    }
    return clean;
  };
  const host = document.querySelector("apple-music-replay");
  const roots = host?.shadowRoot ? [host.shadowRoot] : [];
  for (let i = 0; i < roots.length && roots.length < 50; i++) {
    for (const element of roots[i].querySelectorAll("*"))
      if (element.shadowRoot) roots.push(element.shadowRoot);
  }
  const text = roots
    .flatMap((root) =>
      [...root.children]
        .filter((el) => !["SCRIPT", "STYLE"].includes(el.tagName))
        .map((el) => el.innerText || ""),
    )
    .join("\n");
  const annualYear = text.match(/Your Top Artists of (20\d{2})/)?.[1];
  const selector = roots
    .flatMap((root) => [...root.querySelectorAll("select")])
    .find((el) =>
      [...el.options].some((option) =>
        /^20\d{2}$/.test(option.textContent.trim()),
      ),
    );
  const selectedYear = selector?.selectedOptions?.[0]?.textContent?.trim();
  const year =
    Number.isInteger(options.year) &&
    options.year >= 2000 &&
    options.year <= 2100
      ? String(options.year)
      : annualYear ||
        (/^20\d{2}$/.test(selectedYear || "")
          ? selectedYear
          : String(new Date().getFullYear()));
  const memory = {
    properties: [],
    resources: [],
    visited: 0,
    truncated: false,
  };
  // Inspect data descriptors only: no getters, hidden framework methods, or
  // global browser storage. Traverse the component's own bounded object graph.
  const queue =
    host && options.includeMemory !== false
      ? [{ value: host, path: "replay", depth: 0 }]
      : [];
  const seen = new WeakSet();
  let bytes = 0;
  for (let cursor = 0; cursor < queue.length; cursor++) {
    if (
      memory.visited >= 12000 ||
      performance.now() - started > 300 ||
      bytes > 2500000
    ) {
      memory.truncated = true;
      break;
    }
    const { value, path, depth } = queue[cursor];
    if (!value || typeof value !== "object" || seen.has(value)) continue;
    seen.add(value);
    memory.visited++;
    if (depth > 10) continue;
    if (
      value !== host &&
      (value === window || value === document || value.nodeType)
    )
      continue;
    if (value instanceof Map || value instanceof Set) {
      let index = 0;
      for (const item of value.values()) {
        if (index >= 500) {
          memory.truncated = true;
          break;
        }
        queue.push({
          value: item,
          path: `${path}.entry${index++}`,
          depth: depth + 1,
        });
      }
      continue;
    }
    let descriptors;
    try {
      descriptors = Object.getOwnPropertyDescriptors(value);
    } catch {
      continue;
    }
    const entries = Object.entries(descriptors).slice(0, 500);
    if (value === host)
      memory.properties = entries
        .filter(([name]) => !sensitive.test(name))
        .map(([name, descriptor]) => ({
          name,
          kind:
            "value" in descriptor
              ? typeof descriptor.value
              : "accessor-not-read",
        }));
    const type = descriptors.type?.value;
    const metricKeys = entries
      .map(([name]) => name)
      .filter((name) =>
        /^(playCount|listeningTime|listeningTimeInMillis|minutesListened|totalMinutes|totalPlays|firstPlayed|lastPlayed|topSongs|topArtists|topAlbums|monthlySummaries|musicSummaries)$/i.test(
          name,
        ),
      );
    if (
      (typeof type === "string" &&
        /^(music-summaries|(?:song|artist|album)-period-summaries)$/.test(
          type,
        )) ||
      metricKeys.length
    ) {
      try {
        const data = scrub(value);
        const size = JSON.stringify(data).length;
        if (bytes + size <= 2500000 && memory.resources.length < 150) {
          memory.resources.push({ path, metricKeys, data });
          bytes += size;
        } else memory.truncated = true;
      } catch {
        /* Non-serializable component state is skipped. */
      }
    }
    for (const [name, descriptor] of entries) {
      if (
        sensitive.test(name) ||
        !("value" in descriptor) ||
        typeof descriptor.value !== "object" ||
        !descriptor.value
      )
        continue;
      queue.push({
        value: descriptor.value,
        path: `${path}.${name}`,
        depth: depth + 1,
      });
    }
  }
  let bearer = null;
  for (const iframe of document.querySelectorAll("iframe")) {
    try {
      const url = new URL(iframe.getAttribute("src") || "", location.href);
      if (
        url.origin === page.origin &&
        url.pathname === "/includes/commerce/fetch-proxy.html"
      )
        bearer = url.searchParams.get("devToken");
    } catch {
      /* Ignore unrelated frames. */
    }
  }
  // Reuse already configured MusicKit credentials if the page exposes them;
  // never call authorize() or trigger a second login.
  try {
    const music = window.MusicKit?.getInstance?.();
    sessionToken ||= music?.musicUserToken;
    bearer ||= music?.developerToken;
  } catch {
    /* Some Apple pages use CommerceKit instead. */
  }
  const specs = [
    // Query syntax verified against Apple's Replay bundle in the v0.4.0 export.
    [
      "monthly-summaries",
      "search",
      {
        period: "month",
        year,
        include: "top-songs-abridged,top-albums-abridged,top-artists-abridged",
        "include[song-period-summaries]": "song",
        "include[artist-period-summaries]": "artist",
        "include[album-period-summaries]": "album",
        "omit[resource]": "autos",
      },
    ],
    [
      "year-summary",
      `year-${year}`,
      {
        views:
          "top-artists,top-albums,top-songs,top-stations,top-playlists,top-genres",
        extend:
          "listeningStreaks,dailyAverageListenTimeInMinutes,editorialTags,achievedMilestoneCount",
        "include[artist-period-summaries]": "artist",
        "include[album-period-summaries]": "album",
        "include[song-period-summaries]": "song",
        "include[genre-period-summaries]": "genre",
        "include[playlist-period-summaries]": "playlist",
        "include[station-period-summaries]": "station",
        "extend[song-period-summaries]": "peakMonth",
      },
    ],
    [
      "top-songs",
      `year-${year}/view/top-songs`,
      { limit: "100", "include[song-period-summaries]": "song" },
    ],
    [
      "top-artists",
      `year-${year}/view/top-artists`,
      { limit: "30", "include[artist-period-summaries]": "artist" },
    ],
    [
      "top-albums",
      `year-${year}/view/top-albums`,
      { limit: "30", "include[album-period-summaries]": "album" },
    ],
    ["milestones", "milestones", { ids: `year-${year}` }],
  ];
  const api = {
    credentialsAvailable: { bearer: !!bearer, userSession: !!sessionToken },
    requests: [],
    note: "Replay summaries are bounded imports, not playback logs. Monthly pagination is followed for up to four pages; rankings may be abridged.",
  };
  if (bearer && sessionToken) {
    api.requests = await Promise.all(
      specs.map(async ([name, path, params]) => {
        const url = new URL(
          `https://amp-api.music.apple.com/v1/me/music-summaries/${path}`,
        );
        url.search = new URLSearchParams(params).toString();
        const tick = performance.now();
        try {
          const response = await fetch(url, {
            headers: {
              Authorization: `Bearer ${bearer}`,
              "media-user-token": sessionToken,
            },
            credentials: "omit",
            signal: AbortSignal.timeout(5000),
          });
          const raw = await response.text();
          if (raw.length > 2500000)
            return {
              name,
              path: url.pathname,
              status: response.status,
              error: "Response exceeded diagnostic size limit",
            };
          let body;
          try {
            body = JSON.parse(raw);
          } catch {
            return {
              name,
              path: url.pathname,
              status: response.status,
              error: "Non-JSON response",
            };
          }
          return {
            name,
            path: url.pathname,
            parameters: params,
            status: response.status,
            elapsedMs: Math.round(performance.now() - tick),
            body: scrub(body),
          };
        } catch (error) {
          return {
            name,
            path: url.pathname,
            error:
              error.name === "TimeoutError"
                ? "Request timed out after 5 seconds"
                : "Request failed (network or browser CORS restriction)",
          };
        }
      }),
    );
    const monthly = api.requests.find(
      (request) =>
        request.name === "monthly-summaries" && request.status === 200,
    );
    const visited = new Set();
    for (let pageIndex = 1; monthly?.body?.next && pageIndex < 4; pageIndex++) {
      // Never send Apple's session to a response-supplied host or another API.
      let next;
      try {
        next = new URL(monthly.body.next, "https://amp-api.music.apple.com");
      } catch {
        break;
      }
      if (
        next.origin !== "https://amp-api.music.apple.com" ||
        next.pathname !== "/v1/me/music-summaries/search" ||
        next.username ||
        next.password ||
        visited.has(next.href)
      )
        break;
      visited.add(next.href);
      try {
        const response = await fetch(next, {
          headers: {
            Authorization: `Bearer ${bearer}`,
            "media-user-token": sessionToken,
          },
          credentials: "omit",
          signal: AbortSignal.timeout(5000),
        });
        const raw = await response.text();
        if (!response.ok || raw.length > 2500000) break;
        const body = scrub(JSON.parse(raw));
        if (!Array.isArray(body.data)) break;
        monthly.body.data = [...(monthly.body.data || []), ...body.data].slice(
          0,
          100,
        );
        monthly.body.included = [
          ...(monthly.body.included || []),
          ...(Array.isArray(body.included) ? body.included : []),
        ].slice(0, 1000);
        monthly.body.next = body.next || null;
      } catch {
        break;
      }
    }
    // Ask for fuller views only through monthly resource URLs supplied by Apple.
    // Unsupported views simply leave the abridged winners available.
    const details = [];
    const detailMonths = new Set();
    for (const summary of monthly?.body?.data || []) {
      const a = summary.attributes;
      if (
        summary.type !== "music-summaries" ||
        a?.period !== "month" ||
        Number(a.year) !== Number(year) ||
        !Number.isInteger(a.month) ||
        a.month < 1 ||
        a.month > 12 ||
        detailMonths.has(a.month) ||
        typeof summary.href !== "string"
      )
        continue;
      let url;
      try {
        url = new URL(summary.href, "https://amp-api.music.apple.com");
      } catch {
        continue;
      }
      if (
        url.origin !== "https://amp-api.music.apple.com" ||
        !/^\/v1\/me\/music-summaries\/[a-zA-Z0-9-]+$/.test(url.pathname) ||
        url.pathname.split("/").at(-1) !== summary.id ||
        url.username ||
        url.password
      )
        continue;
      detailMonths.add(a.month);
      url.search = new URLSearchParams({
        views: "top-songs,top-artists,top-albums",
        "include[song-period-summaries]": "song",
        "include[artist-period-summaries]": "artist",
        "include[album-period-summaries]": "album",
      }).toString();
      details.push({ month: a.month, url });
      if (details.length >= 12) break;
    }
    for (let offset = 0; offset < details.length; offset += 3) {
      const batch = await Promise.all(
        details.slice(offset, offset + 3).map(async ({ month, url }) => {
          try {
            const response = await fetch(url, {
              headers: {
                Authorization: `Bearer ${bearer}`,
                "media-user-token": sessionToken,
              },
              credentials: "omit",
              signal: AbortSignal.timeout(5000),
            });
            const raw = await response.text();
            if (!response.ok || raw.length > 2500000) return null;
            return {
              name: `month-${month}`,
              path: url.pathname,
              status: response.status,
              body: scrub(JSON.parse(raw)),
            };
          } catch {
            return null;
          }
        }),
      );
      api.requests.push(...batch.filter(Boolean));
    }
  } else
    api.note +=
      " Direct requests skipped because existing session credentials were unavailable.";
  const annual = api.requests
    .find(
      (request) => request.name === "year-summary" && request.status === 200,
    )
    ?.body?.data?.find(
      (resource) =>
        resource.type === "music-summaries" &&
        Number(resource.attributes?.year) === Number(year),
    );
  const monthlyRequest = api.requests.find(
    (request) => request.name === "monthly-summaries" && request.status === 200,
  );
  const monthIds = new Set();
  const months = (monthlyRequest?.body?.data || []).filter((resource) => {
    const a = resource.attributes;
    if (
      resource.type !== "music-summaries" ||
      a?.period !== "month" ||
      Number(a.year) !== Number(year) ||
      monthIds.has(a.month)
    )
      return false;
    monthIds.add(a.month);
    return true;
  });
  const coverage = {
    annualSummaryReturned: !!annual,
    annualAttributes: annual?.attributes || null,
    monthlySummariesReturned: months.map((resource) => ({
      id: resource.id,
      attributes: resource.attributes,
    })),
    monthlyNextPage: monthlyRequest?.body?.next || null,
    note: "Summaries are as supplied by Apple at capture time. Ranked lists and summaries do not represent a complete event-by-event listening history. Missing months are not assumed to have zero listens.",
  };
  return {
    year: Number(year),
    elapsedMs: Math.round(performance.now() - started),
    memory,
    api,
    coverage,
    notes: [
      "No month/year navigation was performed.",
      "Memory search is bounded and may miss data in closures or inaccessible framework state.",
      "Credentials were used only for requests to Apple and are not included in this report.",
      "A response with missing months or pagination is not proof of complete coverage.",
    ],
  };
}
