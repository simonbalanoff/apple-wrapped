# Apple Wrapped

**An Apple Music recap for people who wish they had Spotify Wrapped.**

Apple Wrapped turns Apple Music Replay data into a personal, animated story: the favorites, close calls, returning artists, and listening patterns that make a year feel like yours.

Built by [Simon Balanoff](https://github.com/simonbalanoff).

## The experience

The recap opens with listening time and consecutive top-five pages for songs, artists, albums, genres, and playlists, wherever those categories are available. It then picks the strongest personal stories the data supports: a close race between favorite songs, an artist’s share of listening time, a returning monthly number one, or the release eras that kept showing up.

The presentation combines related gradients, artwork, restrained motion, and layouts tailored to each story. Pages fit the screen, with keyboard and swipe navigation, optional autoplay, and reduced-motion support.

A separate **Explore stats** view adds depth without interrupting the recap:

- Artist cards and downloadable story images.
- An interactive album crate and detailed song journeys.
- Annual and monthly listening receipts.
- Comparisons between saved years.
- Local friend comparisons, song swaps, and a music quiz.
- A monthly song yearbook that can be saved as an image.

A fictional sample recap lets visitors explore the experience without connecting an account.

## Design and engineering

The project separates data, interpretation, and presentation. A Chrome companion imports Replay summaries; a shared model normalizes them; a fact layer calculates candidate insights with explicit evidence. A modular slide registry selects the experience, while smaller visual components handle charts, timelines, artist portraits, and song comparisons.

Optional AI selects and writes highlights from those calculated facts. It cannot alter the displayed metrics. Unsupported responses fall back to the calculated recap, and caching and request limits keep generation bounded.

**Built with:** React, Vite, JavaScript, CSS, Canvas, a Chrome extension, and an optional Node/Anthropic integration.

## Data and privacy

Listening data and saved years are stored in the browser. Apple authentication stays with Apple and the companion. Friend comparisons run locally from exchanged recap files. When AI stories are enabled, an allowlisted fact summary is sent to Anthropic; Apple credentials and raw responses are excluded.

The app works with the summaries Apple supplies. Missing dates, months, or metrics remain missing, and pages appear only when their required data is available. It does not invent discovery dates or worldwide fan rankings.

## Project status

The experience is implemented and being prepared for a hosted release. Automated tests cover data handling, story selection, imports, comparisons, and page rendering; browser checks cover navigation and responsive layouts.

Apple Wrapped is an independent project and is not affiliated with Apple or Spotify.
