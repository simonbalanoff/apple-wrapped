# Apple Wrapped

A local **React + Vite** app that turns your Apple Music Replay into an animated slideshow with soft gradients: listening time, favorite songs and artists, monthly plot twists, streaks, a personal guessing game, and a shareable lineup poster.

The app runs on your computer at **http://localhost:3000**. No hosted platform or cloud account is needed. Listening stats stay in your browser; Apple authentication stays with Apple and the companion.

## Run locally

Requires Node.js 22.12+ (Node 24 works).

```sh
npm install
npm run dev
```

`npm start` is an alias. The dev server uses port 3000 strictly because the companion allows that exact local origin. Stop any older server on that port first. Vite updates the page as you edit React components.

Click **Preview with sample data** to preview everything without connecting an account. Sample data is fictional and is never saved as your personal recap.

## Connect Apple Music

The homepage fits one screen and shows only what you need to do next:

1. If the extension isn’t connected, download it from the homepage, unzip it, and load the folder through **Developer mode → Load unpacked** in `chrome://extensions` (or `edge://extensions`). Reload the page after installing. You can also load the repo’s `extension/` folder directly.
2. Once the extension is detected, the install instructions disappear. Click **Connect Apple Music** and sign in on Apple’s Replay page. The app imports your stats and brings you back; the Apple tab it opened closes after delivery is acknowledged.
3. After a successful import, the homepage shows **See my Apple Wrapped**. A saved recap can be opened without the extension. Installation and import steps stay hidden until they’re needed again.

Extension detection runs on page load, every five seconds while the tab is visible, and when you return to it. If the extension is disabled, the page shows installation help again unless a saved recap is available.

Open **Settings** for **Refresh my Replay**, **Forget my data**, and information about storage. Refreshing requires the extension; watching a saved recap does not. Only desktop Chrome/Edge can import Replay through the companion. Sample mode works without it.

No Apple Developer account, `.p8` signing key, developer token, or `.env` configuration is needed. Authentication stays on Apple’s website. The website also provides a ZIP download of the extension.

## Project structure

- `site/src/App.jsx`: setup/slideshow switching and data gate.
- `site/src/components/Setup.jsx`: the current homepage action.
- `site/src/components/setup-state.js`: prioritizes import, saved recap, extension detection, and installation states.
- `site/src/components/Settings.jsx`: refresh, forget, and data information.
- `site/src/components/FitViewport.jsx`: keeps homepage and slide content within the viewport.
- `site/src/slideshow/StoryPlayer.jsx`: navigation, swipe gestures, keyboard, and autoplay.
- `site/src/stories/facts.js`: calculated highlights with their evidence and availability rules.
- `site/src/stories/plan.js`: selects distinct highlights and validates AI copy.
- `site/src/insights/music.js`: reusable receipt, artist-card, release-age, identity, and comparison calculations.
- `site/src/insights/components.jsx`: shared pickers, file imports, evidence, metrics, and pagination.
- `site/src/library.js`: allowlisted portable recap files and multi-year library helpers.
- `site/src/card-share.js`: story and artist-card PNG exports.
- `site/src/stories/useStoryPlan.js`: optional AI generation, cancellation, and local caching.
- `server/recap-api.mjs`: local-only AI endpoint, provider request limit, and in-memory cache.
- `site/src/slideshow/registry.js`: connects selected highlights to modular slide components.
- `site/src/slideshow/slides/`: individual slide components and their styles.
- `site/src/useReplay.js`: local persistence and companion connection lifecycle.
- `site/src/styles.css`: setup and shared UI styles, with local system fonts.
- `site/src/slideshow/slideshow.css`: shared player layout, typography, and color themes.
- `site/src/game.js`: personal music-mystery rules.
- `site/src/share.js`: lineup poster PNG export.
- `extension/`: canonical Chrome companion, fixed-origin bridge, and Apple data collector.
- `extension/replay-model.js`: shared normalization and story calculations.
- `scripts/build-product.mjs`: packages the companion ZIP with Node's built-in APIs.
- `vite.config.js`: local React development/build configuration.

## Personalized stories

Wrapped chooses up to seven distinct calculated highlights, then adds interactive artist cards, an album crate, song journeys, listening receipts, a time machine when older years are saved, a quiz, a monthly song yearbook, a friend comparison, and the lineup. Pages appear only when their required data is available. Sparse imports produce shorter recaps.

Available highlights include changes in monthly favorite artists, consecutive months at number one, close top-song races or landslides, different top-song/top-artist winners, artists with several returned favorite tracks, the month with the most unique artists, release decades, catalog-genre outliers, shared composer credits, and a song’s first/last recorded dates within the summary year. Additional candidates cover an artist’s share of annual minutes, the play-weighted age of dated releases, returning monthly number ones, large increases between consecutive months, a listening-style interpretation, and the longest reported streak.

Every highlight exposes **How this was calculated**. Missing months break consecutive runs. Counts from the returned top-song list are labeled as such. Release dates may describe reissues. Genre tags are not moods; a first recorded date in a year is not proof of a first-ever listen. Metadata-dependent pages are omitted when coverage is insufficient. The sample recap always runs locally and never generates a paid AI request.

## Optional AI-written stories

The calculated recap works without an API key. AI can select and write the highlights using the same facts, through a local Vite endpoint. The model never generates executable code or alters the figures shown on the page.

To enable it, add these settings to your existing root `.env` file (see `.env.example`):

```dotenv
ANTHROPIC_API_KEY=your_key_here
AI_MAX_GENERATIONS=25
```

Restart the Vite server, reload the app, then enable **AI-written stories** in **Settings**. The preference is off by default. Keep the key on the server; never give it a `VITE_` prefix or put it in browser code. This uses Anthropic directly and adds no hosting-platform dependency.

The current model is `claude-haiku-5-5`. The server sends only a compact allowlisted summary of candidate facts to Anthropic, excluding raw Apple responses, credentials, artwork, and unrelated profile fields. Names and titles are treated as untrusted data. The response is structured JSON referring to available story IDs and known placeholders. Unknown references, literal numeric claims, malformed or truncated output, provider errors, and timeouts fall back to the calculated recap. AI wording is identified as **AI-assisted**; its interpretation is not an independently verified musicological analysis.

Cost controls:

- One provider request per uncached recap, with concurrent requests coalesced. There are no automatic provider retries.
- At most **25 provider requests per server session** by default, including failed attempts. Set `AI_MAX_GENERATIONS=0` to disable generation. This is a request limit, not a monthly provider spending cap; restarting Vite resets it.
- Prompts are limited in size and output is capped at **2,200 tokens**, including thinking tokens. No paid tools, audio, generated images, or web searches are requested.
- A local browser cache and bounded server memory cache reuse results when the relevant facts match. A changed import is recalculated; rewatching an unchanged recap does not generate again.
- Cancelling stops the browser from waiting. An already-sent provider request may still finish and count toward the session limit.

At the currently documented [Haiku rates](https://platform.claude.com/docs/en/models/haiku-5-5/overview), an illustrative 8,000 input tokens and 2,000 total output tokens costs **$0.0018** before tax or other services. Actual usage varies. Provider billing limits remain separate from this app’s request limit.

**Forget my data** clears saved years, the current recap, the friend comparison, and the AI result in the browser and asks the local server to clear cached results, without resetting its generation limit. It does not retract data already processed by the AI provider. With AI disabled, no listening data is sent to Anthropic. The exported static app also works without the local endpoint, using calculated stories.

## Artist cards, receipts, and comparisons

- **Artist cards:** choose among five returned artists, inspect annual minutes, annual listening share and monthly wins, and save a PNG. Track counts are scoped to returned favorites unless Apple explicitly supplies an annual unique-song count. No global percentile or fandom score is invented.
- **Receipts:** browse up to 20 returned songs, artists, albums, playlists, or genres; choose a returned month; page through five rows at a time; save a CSV. Monthly data may be an abridged list or just one winner. Missing items and metrics remain missing, never zero.
- **Album crate:** browse up to 20 returned albums, with artwork and available play/minute totals.
- **Song journeys:** inspect the first three returned songs, annual metrics, valid dates within the summary year, and the monthly ranks actually supplied. Absence from a ranking is not zero plays or a discovery date.
- **Time machine:** open **Settings → Your years & backups** to import a year from Apple, switch saved years, or restore a recap JSON file. Up to 12 personal years are retained separately. Comparisons show shared favorites, entries new to the returned list, and reported minute/release-age changes. Different import cutoffs are disclosed.
- **Friend comparison:** save your recap JSON, exchange files, and open your friend’s same-year recap on the comparison page. Shared artists/songs, one song each to swap, and a conditional shared-artist quiz run entirely in this browser. There is no account, upload service, worldwide matching pool, or hosted party. Remove a friend’s recap on that page, or use **Forget my data** to clear all saved listening data. Sample comparisons do not overwrite personal comparisons.
- **Apple milestones:** explicit returned title/description fields are retained and shown conditionally. The collector does not derive a fan rank from an unknown milestone schema. Some badges may need an additional mapping once their actual payload is verified.

The collector follows up to four same-origin monthly search pages and attempts fuller monthly views only from validated resource URLs supplied by Apple, with three concurrent requests and at most 12 months. Unsupported detail requests retain the original abridged winners. These extra views and milestone display fields still need verification against a fresh signed-in Apple import; fixtures verify fallback, bounds, and credential isolation. Older saved recaps remain readable and can be refreshed to gain the extra detail.

All new pages use the existing soft gradients and viewport fitting. Each page is a separate component; reusable calculations live outside React. AI may select and word highlights, but it does not calculate cards, comparisons, rankings, dates, or totals. Friend data and the multi-year library are not sent to the AI service.

## Slideshow controls

Use **Next page**, **Previous**, or the progress segments to navigate. Arrow keys and horizontal swipes work too; Home/End jump to the first/last page and Escape returns to setup. Slides fit the available viewport without scrolling. Compact layouts and automatic content fitting keep statistics and controls visible on smaller screens.

Autoplay is optional and starts off. **Play automatically** advances every nine seconds; Space toggles it outside buttons. It pauses while the browser tab is hidden and waits on interactive pages, including receipts, cards, comparisons, and the mystery. Interacting with slide controls stops autoplay. Animations respect the system’s reduced-motion preference. Sample mode is clearly labeled and never overwrites your saved recap.

## Add a slide

1. Create a component in `site/src/slideshow/slides/` with its own CSS file. Import that CSS from the component. Components receive `{data, stories, notify}`; `data` is the validated recap and `stories` contains derived comparisons.
2. Import the component in `site/src/slideshow/registry.js` and add an entry to `SLIDES` where you want it:

```js
{
  id: 'albums',
  label: 'Your albums',
  theme: 'lavender', // dawn, lavender, rose, dusk, ocean, or blush
  component: Albums,
  when: ({data}) => data.topAlbums.some(album => album.name),
}
```

Use the shared `.slide-layout`, `.slide-copy`, `.eyebrow`, and `.slide-description` styles. Give the main heading `id="slide-heading"` and `tabIndex={-1}` for keyboard focus. Set `interactive: true` for games that should wait for the visitor during autoplay. Omit `when` for pages that work with every valid recap; otherwise skip pages whose data is unavailable. Keep dates, totals, and claims grounded in the returned data.

The player builds progress indicators and navigation from the registry. Adding a page does not require changing the player or `App.jsx`. To add a calculated highlight, add its evidence-backed candidate to `facts.js` and its descriptor to the registry; its selection group prevents repetitive pages. Include a representative fixture in the React tests for any new data requirements.

## Build and preview

```sh
npm run build
npm run preview
```

The build is a portable static app in `site/dist/`; preview uses http://localhost:3000. The companion ZIP contains only the ten required production files. There is no hosting-platform manifest or runtime dependency. The default recap runs in the browser. Optional AI mode sends the selected fact summary through the local Vite server to Anthropic.

## Checks

```sh
npm run check
npm test
```

The React tests compile the real JSX with Vite and cover conditional setup states, saved recaps, busy and sample states, every registered slide, and missing optional statistics. Bridge tests check detection after the extension is invalidated and restored. Companion tests cover origin/tab/nonce isolation, cancellation, acknowledgment, and recovery. The verified captured Replay data normalizes to 11 months, 100 named songs, 20 artists, and the reported 97-day streak. The complete new cross-tab browser flow still requires a signed-in browser run.

## Data and limitations

The companion reads the named Apple Music session cookie and Apple's existing web-player developer token, then makes the verified private Replay requests directly to Apple. It sends **only allowlisted, normalized listening metrics and catalog metadata** to the initiating localhost tab. Credentials and raw response objects do not enter the React app. The browser stores the recap in localStorage. A pending normalized import is kept in the extension session until acknowledgment or cancellation.

Available summaries include annual totals, released monthly totals/winners, top-song play counts and peak months, artist/album/genre/playlist stats, streaks, and milestones. They are not a complete individual playback log. Genres and artist credits can overlap. Missing months aren't assumed to be zero, and annual/monthly totals are preserved independently. Apple can change these private interfaces. Apple Wrapped is independent of Apple.

Real downloaded exports, `.env`, private `.p8` keys, build output, and generated ZIPs are ignored by Git. No personal export is bundled into sample mode. The safe `.env.example` template is tracked; real credentials remain ignored.
