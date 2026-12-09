# Apple Wrapped

**An Apple Music recap for people who wish they had Spotify Wrapped.**

Your top five. The song that almost took first place. The artist who came back months later. Apple Wrapped turns Apple Music Replay into an animated, interactive story about your year in music.

![Apple Wrapped opening slide with large album covers fanned into an arch and flowing purple gradients.](docs/images/recap.jpg)

## Try the demo

[Open Apple Wrapped](https://apple-wrapped-eight.vercel.app/), then choose **Preview with sample data** to explore a complete recap. The preview uses a fictional listening year and needs no account or extension.

For your own recap, a companion browser extension imports your Apple Music Replay stats on desktop. The homepage guides the current setup step, then takes you straight into your Wrapped when your data is ready. On a phone, open a saved recap file or try the sample.

## Follow the thread

After an opening fan of favorite album covers, one line connects the year: height shows monthly listening minutes, and color identifies each month’s top artist. Hover, drag, or use the arrow keys to explore a month. A dedicated panel shows its artist and listening total without covering the chart.

The thread returns throughout the recap, connecting individual stories to the wider year, and becomes part of the final shareable card.

![Interactive listening thread with monthly artist artwork, a highlighted month, and a dedicated details panel.](docs/images/listening-thread.jpg)

## Favorites first. Then the surprises.

The top-five pages run back to back: songs, artists, albums, genres, and playlists, when available. Each keeps all five favorites visible, with a larger spotlight on number one.

The recap also selects up to three stories supported by the listener’s data: a close race between songs, a returning favorite, or how much of the year belonged to one artist. Listening streaks, release decades, and a monthly song yearbook add other ways to look back when the data supports them.

| Your favorites                                                                                                                     | The stories behind them                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| ![Top five songs, featuring a large cover for the number-one track alongside the other four favorites.](docs/images/top-songs.jpg) | ![The two leading songs compared by their annual play counts.](docs/images/song-race.jpg) |

## A year worth keeping

Explore the year’s monthly number-one songs in an artwork-led calendar, with clear month labels and a shared song-details panel. Then finish with an interactive foil trading card containing favorite artwork, top artists, your leading song, listening time, and your thread. Tilt the card to catch the light, or turn it over to see your top five songs. The visible **Download card** button saves both sides together in one image. Separate 5:7 front and back PNGs are also available from the page menu, alongside story cards and the song yearbook.

| Your year in songs                                                                                                     | Your recap card                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![A calendar of album covers with prominent month labels and details for the selected song.](docs/images/yearbook.jpg) | ![Closing slide with a shareable card of album artwork, top artists, favorite song, listening thread, and total minutes.](docs/images/recap-poster.jpg) |

<details>
<summary>See the homepage, extension, and mobile experience</summary>

The homepage shares the recap’s visual style and shows only the setup action still needed. On phones, the thread’s details sit below the chart so the graph stays clear.

![Homepage with the extension setup panel and a sample recap preview.](docs/images/homepage.jpg)

The companion uses the same icon and typography in a quieter charcoal popup.

<img src="docs/images/extension.png" width="320" alt="Apple Wrapped companion with flowing pastel threads, a clear import status, and a soft ivory Open Apple Wrapped button." />

<img src="docs/images/listening-thread-mobile.jpg" width="320" alt="Phone view of the listening thread, with a readable month panel below the chart." />

</details>

## Behind the experience

- **Modular slides.** A slide registry separates page components, data requirements, and story ordering, so new pages can be added without growing one giant component.
- **Procedural backgrounds.** Four WebGL/GLSL styles—ribbons, liquid silk, glass pools, and constellations—blend smoothly through the recap. Backgrounds use no images or videos. Related pages share a style and color family: violet for the introduction, blue for the rankings, teal-green for the personal stories, then violet for the closing chapter.
- **Designed for the screen.** The recap fits the viewport, supports keyboard and swipe navigation, and offers optional autoplay. Charts and cards keep their own touch gestures; interactive pages wait while you explore. Reduced motion uses a still background; CSS gradients provide a fallback when WebGL is unavailable.
- **Exportable keepsakes.** The interactive trading card and its PNG downloads use the same Canvas renderer, keeping artwork, typography, and layout consistent. The yearbook also exports as an illustrated calendar.

**Built with:** React · Vite · JavaScript · CSS · WebGL / GLSL · Canvas · Chrome extension APIs.

## Your data stays yours

Listening data and saved years stay in your browser. You sign in on Apple’s own site; the extension uses Apple’s sign-in cookie locally to retrieve Replay, then sends only filtered listening statistics to the website. [Privacy & permissions](extension/privacy.html).

Story selection, statistics, and wording are calculated locally from the imported Replay data. There is no external story-generation service.

Every statistic is limited to the data Apple returns. Missing months remain gaps, and pages appear only when their required data is available. The app does not invent discovery dates or worldwide fan rankings.

---

An independent project by [Simon Balanoff](https://github.com/simonbalanoff). Not affiliated with Apple or Spotify. All screenshots use fictional sample listening data.

The companion’s [Chrome Web Store release guide](docs/chrome-store.html) includes publishing steps, permission explanations, and listing copy. Production builds connect to [apple-wrapped-eight.vercel.app](https://apple-wrapped-eight.vercel.app/); `npm run dev` keeps a separate localhost companion.
