# Apple Wrapped

A local **React + Vite** app that turns your Apple Music Replay into monthly stories, listening streaks, song receipts, a personal guessing game, and a shareable lineup poster.

The app runs on your computer at **http://localhost:3000**. No hosted platform or cloud account is needed. Listening stats stay in your browser; Apple authentication stays with Apple and the companion.

## Run locally

Requires Node.js 22.12+ (Node 24 works).

```sh
npm install
npm run dev
```

`npm start` is an alias. The dev server uses port 3000 strictly because the companion allows that exact local origin. Stop any older server on that port first. Vite updates the page as you edit React components.

Click **Take a peek with sample data** to preview everything without connecting an account. Sample data is fictional and is never saved as your personal recap.

## Connect Apple Music

1. Open `chrome://extensions` in desktop Chrome (or `edge://extensions` in Edge).
2. If the companion is already installed from this repo's `extension/` folder, reload it. It should now say **Apple Wrapped — Apple Music companion v1.1.0**. Otherwise enable **Developer mode**, click **Load unpacked**, and select the `extension` folder.
3. Open http://localhost:3000 and click **Connect Apple Music**. The companion opens Replay; sign in directly with Apple if needed. Your recap imports automatically and the app brings you back. The Apple tab it created closes after delivery is acknowledged.

The website can also download a ZIP of the companion and show setup instructions. Installation is a one-time step; regular imports require no files, copied tokens, API keys, or month-by-month clicking. The companion popup focuses the local app.

**Refresh my Replay** retrieves the current year's released summaries again. **Forget my data** removes the browser's saved recap. Cancelling an import discards the pending handoff. Only desktop Chrome/Edge are supported by this companion.

## Project structure

- `site/src/App.jsx`: React UI components and interactions.
- `site/src/useReplay.js`: local persistence and companion connection lifecycle.
- `site/src/styles.css`: responsive styling, with local system fonts.
- `site/src/game.js`: personal music-mystery rules.
- `site/src/share.js`: lineup poster PNG export.
- `extension/`: canonical Chrome companion, fixed-origin bridge, and Apple data collector.
- `extension/replay-model.js`: shared normalization and story calculations.
- `scripts/build-product.mjs`: packages the companion ZIP with Node's built-in APIs.
- `vite.config.js`: local React development/build configuration.

## Build and preview

```sh
npm run build
npm run preview
```

The build is a portable static app in `site/dist/`; preview uses http://localhost:3000. The companion ZIP contains only the ten required production files. There is no hosting-platform manifest or runtime dependency. The UI never sends personal stats to a server.

## Checks

```sh
npm run check
npm run check:product
npm run test:product
npm run test:extension
npm run test:website
```

The React tests compile the real JSX with Vite and render both the landing page and imported recap. Companion tests cover origin/tab/nonce isolation, cancellation, acknowledgment, and recovery. Backend experiments use mocked requests. The verified captured Replay data normalizes to 11 months, 100 named songs, 20 artists, and the reported 97-day streak. The complete new cross-tab browser flow still requires a signed-in browser run.

## Data and limitations

The companion reads the named Apple Music session cookie and Apple's existing web-player developer token, then makes the verified private Replay requests directly to Apple. It sends **only allowlisted, normalized listening metrics and catalog metadata** to the initiating localhost tab. Credentials and raw response objects do not enter the React app. The browser stores the recap in localStorage. A pending normalized import is kept in the extension session until acknowledgment or cancellation.

Available summaries include annual totals, released monthly totals/winners, top-song play counts and peak months, artist/album/genre/playlist stats, streaks, and milestones. They are not a complete individual playback log. Genres and artist credits can overlap. Missing months aren't assumed to be zero, and annual/monthly totals are preserved independently. Apple can change these private interfaces. Apple Wrapped is independent of Apple.

Real downloaded exports, `.env`, private `.p8` keys, build output, and generated ZIPs are ignored by Git. No personal export is bundled into sample mode.

## Earlier research tools

The optional original API lab remains available separately:

```sh
npm run lab
```

It runs at **http://localhost:3001/lab** and uses the MusicKit credentials in `.env` (see `.env.example`). The main React app and companion don't use those credentials. The lab tested our own MusicKit login against both API hosts; it authenticated but didn't return the richer Replay metrics. The Apple web-session route used by the companion did.

To inspect a downloaded Apple privacy CSV/ZIP locally:

```sh
python3 scripts/inspect_export.py data/apple-export/
```

The earlier probes and extension diagnostics remain for research, but the production companion uses the direct local handoff.
