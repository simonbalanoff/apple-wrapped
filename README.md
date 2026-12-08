# Apple Wrapped

**An Apple Music recap for people who wish they had Spotify Wrapped.**

Apple Wrapped turns Apple Music Replay data into a personal, animated story: the favorites, close calls, returning artists, and listening patterns that make a year feel like yours.

![Apple Wrapped opening screen with the year and an animated purple gradient.](docs/images/recap.jpg)

## The experience

The recap opens with listening time and consecutive top-five pages for songs, artists, albums, genres, and playlists, wherever those categories are available. It then picks the strongest personal stories the data supports: a close race between favorite songs, an artist’s share of listening time, a returning monthly number one, or the release eras that kept showing up.

An artwork-led opening leads into listening time, favorites, and the stories behind the rankings. The song race counts up to the real totals before revealing the gap; the closing recap brings the year into one shareable poster. Related gradients and layouts tailored to each story keep the pages connected. Pages fit the screen, with keyboard and swipe navigation, optional autoplay, and reduced-motion support.

A separate **Explore stats** view adds depth without interrupting the recap:

- Artist cards and downloadable story images.
- An interactive album crate and detailed song journeys.
- Annual and monthly listening receipts.
- Comparisons between saved years.
- Local friend comparisons, song swaps, and a music quiz.
- A monthly song yearbook that can be saved as an image.

A fictional sample recap lets visitors explore the experience without connecting an account.

## Screenshots

Screenshots use fictional sample listening data.

| Top-five favorites | Personal listening highlights |
| --- | --- |
| ![Top five songs with annual play counts.](docs/images/top-songs.jpg) | ![A comparison of the two most-played songs.](docs/images/song-race.jpg) |

| Monthly song yearbook | Listening receipts |
| --- | --- |
| ![A month-by-month grid of favorite songs.](docs/images/yearbook.jpg) | ![Annual listening receipts with ranked songs, plays, and available minutes.](docs/images/listening-receipts.jpg) |

**Built with:** React, Vite, JavaScript, CSS, Canvas, a Chrome extension, and an optional Node/Anthropic integration.

## Data and privacy

Listening data and saved years are stored in the browser. Apple authentication stays with Apple and the companion. Friend comparisons run locally from exchanged recap files. When AI stories are enabled, an allowlisted fact summary is sent to Anthropic; Apple credentials and raw responses are excluded.

The app works with the summaries Apple supplies. Missing dates, months, or metrics remain missing, and pages appear only when their required data is available. It does not invent discovery dates or worldwide fan rankings.

Apple Wrapped is an independent project and is not affiliated with Apple or Spotify.
