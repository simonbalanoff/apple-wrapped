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

Click **Take a peek with sample data** to preview everything without connecting an account. Sample data is fictional and is never saved as your personal recap.

## Connect Apple Music

1. Open `chrome://extensions` in desktop Chrome (or `edge://extensions` in Edge).
2. If the companion is already installed from this repo's `extension/` folder, reload it. It should now say **Apple Wrapped — Apple Music companion v1.1.0**. Otherwise enable **Developer mode**, click **Load unpacked**, and select the `extension` folder.
3. Open http://localhost:3000. Follow the setup steps and click **Check connection**, then **Connect Apple Music**. The companion opens Replay; sign in directly with Apple if needed. Your recap imports automatically and the app brings you back. The Apple tab it created closes after delivery is acknowledged.

No Apple Developer account, `.p8` signing key, developer token, or `.env` configuration is needed. Sign-in happens on Apple’s Replay website; the companion uses that existing session.

4. Once collection succeeds, **See my Apple Wrapped** unlocks. Click it to open your slideshow. A saved recap also unlocks it when you return. The button stays disabled during a new import.

The website can also download a ZIP of the companion and show setup instructions. Installation is a one-time step; regular imports require no files, copied tokens, API keys, or month-by-month clicking. The companion popup focuses the local app.

**Refresh my Replay** retrieves the current year's released summaries again. **Forget my data** removes the browser's saved recap. Cancelling an import discards the pending handoff. Only desktop Chrome/Edge are supported by this companion.

## Project structure

- `site/src/App.jsx`: setup/slideshow switching and data gate.
- `site/src/components/Setup.jsx`: extension installation, connection, and import steps.
- `site/src/slideshow/StoryPlayer.jsx`: navigation, swipe gestures, keyboard, and autoplay.
- `site/src/slideshow/registry.js`: slide order, themes, and data availability rules.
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

## Slideshow controls

Use **Next page**, **Previous**, or the progress segments to navigate. Arrow keys and horizontal swipes work too; Home/End jump to the first/last page and Escape returns to setup. Slides fit the available viewport without scrolling. Compact layouts and automatic content fitting keep statistics and controls visible on smaller screens.

Autoplay is optional and starts off. **Play automatically** advances every nine seconds; Space toggles it outside buttons. It pauses while the browser tab is hidden and waits on the interactive mystery page. Interacting with slide controls stops autoplay. Animations respect the system’s reduced-motion preference. Sample mode is clearly labeled and never overwrites your saved recap.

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

The player builds progress indicators and navigation from the registry. Adding a page does not require changing the player or `App.jsx`. Include a representative fixture in the React tests for any new data requirements.

## Build and preview

```sh
npm run build
npm run preview
```

The build is a portable static app in `site/dist/`; preview uses http://localhost:3000. The companion ZIP contains only the ten required production files. There is no hosting-platform manifest or runtime dependency. The UI never sends personal stats to a server.

## Checks

```sh
npm run check
npm test
```

The React tests compile the real JSX with Vite and cover the setup gate, busy and sample states, every registered slide, and missing optional statistics. Companion tests cover origin/tab/nonce isolation, cancellation, acknowledgment, and recovery. The verified captured Replay data normalizes to 11 months, 100 named songs, 20 artists, and the reported 97-day streak. The complete new cross-tab browser flow still requires a signed-in browser run.

## Data and limitations

The companion reads the named Apple Music session cookie and Apple's existing web-player developer token, then makes the verified private Replay requests directly to Apple. It sends **only allowlisted, normalized listening metrics and catalog metadata** to the initiating localhost tab. Credentials and raw response objects do not enter the React app. The browser stores the recap in localStorage. A pending normalized import is kept in the extension session until acknowledgment or cancellation.

Available summaries include annual totals, released monthly totals/winners, top-song play counts and peak months, artist/album/genre/playlist stats, streaks, and milestones. They are not a complete individual playback log. Genres and artist credits can overlap. Missing months aren't assumed to be zero, and annual/monthly totals are preserved independently. Apple can change these private interfaces. Apple Wrapped is independent of Apple.

Real downloaded exports, `.env`, private `.p8` keys, build output, and generated ZIPs are ignored by Git. No personal export is bundled into sample mode.
