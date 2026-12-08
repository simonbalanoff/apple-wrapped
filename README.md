# Apple Wrapped

**An Apple Music recap for people who wish they had Spotify Wrapped.**

Apple Wrapped turns Apple Music Replay data into a personal, animated story: the favorites, close calls, returning artists, and listening patterns that make a year feel like yours.

![Apple Wrapped opening screen with the year and an animated purple gradient.](docs/images/recap.jpg)

## The experience

The recap opens with a listening thread and listening time, followed by consecutive top-five pages for songs, artists, albums, genres, and playlists, wherever those categories are available. Release-decade and full listening-streak pages appear when supported. It also picks up to three personal stories the data supports: a close race between favorite songs, an artist’s share of listening time, a returning monthly number one, or the release eras that kept showing up.

An artwork-led opening leads into listening time, favorites, and the stories behind the rankings. The song race counts up to the real totals before revealing the gap; the closing recap brings the year into one shareable poster. A procedural WebGL shader draws four background styles without image or video assets: ribbons, liquid-glass pools, liquid silk, and drifting constellations. Page categories share a style—all five ranking pages use liquid silk—with neighboring tints per slide. The recap moves through each material once: ribbon introduction, silk rankings and streaks, glass personal stories, then constellation decades, yearbook, and ending. The four styles blend within one shader for smooth transitions. The same background and typography connect the homepage and recap, with quieter visuals behind dense statistics. Reduced motion renders a still shader frame, and CSS gradients remain available when WebGL is unsupported. Pages fit the screen, with keyboard and swipe navigation, optional autoplay, and reduced-motion support.

The **listening thread** follows the year’s listening volume in one continuous drawing. Height measures total monthly minutes, color identifies each month’s top artist, and missing data leaves gaps. It appears in the opening, a view explored by hovering, touch scrubbing, or keyboard, a small contextual thread throughout the recap, and the final shareable recap.

A fictional sample recap lets visitors try the same ordered experience without connecting an account. Every page belongs to the recap; there are no extra stats menus or alternate browsing modes. Story cards, the monthly song yearbook, and the final recap can be saved from the page menu.

## Screenshots

Screenshots use fictional sample listening data.

| Top-five favorites | Personal listening highlights |
| --- | --- |
| ![Top five songs with annual play counts.](docs/images/top-songs.jpg) | ![A comparison of the two most-played songs.](docs/images/song-race.jpg) |

| Homepage | Monthly song yearbook |
| --- | --- |
| ![Homepage with the recap’s purple gradients, consistent typography, and current setup action.](docs/images/homepage.jpg) | ![A month-by-month grid of favorite songs.](docs/images/yearbook.jpg) |

| Your listening thread | The year to keep |
| --- | --- |
| ![Monthly listening minutes plotted as a colored thread, with the selected month’s leading artist.](docs/images/listening-thread.jpg) | ![A final recap poster with a listening thread, top artists, favorite song, and minutes.](docs/images/recap-poster.jpg) |

**Built with:** React, Vite, JavaScript, CSS, WebGL/GLSL, Canvas, a Chrome extension, and an optional Node/Anthropic integration.

## Data and privacy

Listening data and saved years are stored in the browser. Apple authentication stays with Apple and the companion. When AI stories are enabled, an allowlisted fact summary is sent to Anthropic; Apple credentials and raw responses are excluded.

The app works with the summaries Apple supplies. Missing dates, months, or metrics remain missing, and pages appear only when their required data is available. It does not invent discovery dates or worldwide fan rankings.

Apple Wrapped is an independent project and is not affiliated with Apple or Spotify.
