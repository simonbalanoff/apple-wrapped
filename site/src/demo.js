// Deliberately fictional sample data. No real user's export is bundled.
const artists = [
  "Radiohead",
  "Frank Ocean",
  "Four Tet",
  "Sade",
  "Khruangbin",
  "LCD Soundsystem",
];
const songs = [
  ["Everything In Its Right Place", "Radiohead", 96, 3],
  ["Nights", "Frank Ocean", 84, 8],
  ["Two Thousand and Seventeen", "Four Tet", 77, 6],
  ["No Ordinary Love", "Sade", 69, 10],
  ["Texas Sun", "Khruangbin", 61, 7],
  ["Dance Yrself Clean", "LCD Soundsystem", 54, 11],
  ["Weird Fishes / Arpeggi", "Radiohead", 51, 2],
  ["Pink + White", "Frank Ocean", 48, 5],
  ["Baby", "Four Tet", 45, 4],
  ["The Sweetest Taboo", "Sade", 40, 9],
];
const songArtwork = [
  "kid-a",
  "blonde",
  "new-energy",
  "love-deluxe",
  "texas-sun",
  "this-is-happening",
  "in-rainbows",
  "blonde",
  "sixteen-oceans",
  "promise",
];
const albumArtwork = [
  "in-rainbows",
  "blonde",
  "new-energy",
  "love-deluxe",
  "texas-sun",
  "this-is-happening",
];
const art = (name) => `/demo-artwork/${name}.jpg`;
const monthMinutes = [
  2800, 3100, 2400, 3800, 4100, 3600, 2900, 4800, 5200, 6100, 7200,
];
const catalog = songs.map(([name, artist, plays, peakMonth], index) => ({
  id: `sample-song-${index}`,
  rank: index + 1,
  name,
  artist,
  plays,
  peakMonth,
  artwork: art(songArtwork[index]),
  minutes: null,
  firstPlayed: `2026-02-${String(index + 1).padStart(2, "0")}T12:00:00Z`,
  lastPlayed: "2026-11-27T18:00:00Z",
  genres: [],
  composer: "",
  durationMs: null,
  releaseDate: "",
}));
export const DEMO = {
  schemaVersion: 1,
  year: 2026,
  importedAt: "2026-12-03T00:00:00Z",
  demo: true,
  totals: {
    minutes: monthMinutes.reduce((sum, value) => sum + value, 0),
    songs: 2804,
    artists: 638,
    albums: 312,
    genres: 54,
  },
  dailyAverage: 126,
  streak: { days: 61, start: "2026-03-02", end: "2026-05-01" },
  months: monthMinutes.map((minutes, index) => ({
    month: index + 1,
    minutes,
    songs: 240 + index * 27,
    artists: 70 + index * 9,
    topArtist: {
      id: `sample-artist-${index % 6}`,
      name: artists[index % 6],
      artwork: art(`artist-${index % 6}`),
    },
    topSong: catalog[index % catalog.length],
    topAlbum: {
      name: ["In Rainbows", "Blonde", "New Energy", "Love Deluxe"][index % 4],
      artist: artists[index % 6],
      artwork: "",
    },
  })),
  topSongs: catalog,
  topArtists: artists.map((name, index) => ({
    id: `sample-artist-${index}`,
    rank: index + 1,
    name,
    artist: "",
    artwork: art(`artist-${index}`),
    minutes: 4200 - index * 430,
    plays: 810 - index * 80,
  })),
  topAlbums: [],
  topGenres: [
    { name: "Alternative", minutes: 10000 },
    { name: "Electronic", minutes: 7000 },
    { name: "R&B", minutes: 5000 },
    { name: "Soul", minutes: 4000 },
    { name: "Indie", minutes: 3500 },
  ],
  playlists: [],
  coverage: {
    monthlyNext: false,
    monthsReturned: 11,
    note: "Fictional sample data for preview only.",
  },
};

// Extra fictional metrics exercise the same conditional pages as real imports.
const releaseDates = [
  "2000-10-02",
  "2016-08-20",
  "2017-09-29",
  "1992-10-26",
  "2020-02-07",
  "2010-05-17",
  "2007-10-10",
  "2016-08-20",
  "2020-01-23",
  "1985-11-04",
];
DEMO.topSongs.forEach((song, index) => {
  song.releaseDate = releaseDates[index];
  song.genres = [
    index === 3 || index === 9
      ? "Soul"
      : index === 2 || index === 5 || index === 8
        ? "Electronic"
        : "Alternative",
  ];
});
DEMO.topAlbums = [
  ["In Rainbows", "Radiohead"],
  ["Blonde", "Frank Ocean"],
  ["New Energy", "Four Tet"],
  ["Love Deluxe", "Sade"],
  ["Texas Sun", "Khruangbin"],
  ["This Is Happening", "LCD Soundsystem"],
].map(([name, artist], i) => ({
  id: `sample-album-${i}`,
  rank: i + 1,
  name,
  artist,
  artwork: art(albumArtwork[i]),
  minutes: 2100 - i * 190,
  plays: 210 - i * 17,
}));
DEMO.playlists = [
  {
    id: "sample-playlist-1",
    rank: 1,
    name: "Evening rotation",
    artist: "",
    minutes: 3250,
    plays: null,
    artwork: "",
  },
  ...["On the way home", "Slow mornings", "Long walks", "After hours"].map(
    (name, index) => ({
      id: `sample-playlist-${index + 2}`,
      rank: index + 2,
      name,
      artist: "",
      minutes: 2800 - index * 400,
      plays: null,
      artwork: "",
    }),
  ),
];
DEMO.months.forEach((month, i) => {
  month.topAlbum = DEMO.topAlbums[i % DEMO.topAlbums.length];
  month.rankings = {
    songs: Array.from({ length: 5 }, (_, j) => ({
      ...catalog[(i + j) % catalog.length],
      rank: j + 1,
      plays: Math.max(3, 22 - j * 3 + (i % 4)),
      minutes: null,
    })),
    artists: Array.from({ length: 5 }, (_, j) => ({
      ...DEMO.topArtists[(i + j) % artists.length],
      rank: j + 1,
      minutes: 600 - j * 70,
      plays: null,
    })),
    albums: Array.from({ length: 5 }, (_, j) => ({
      ...DEMO.topAlbums[(i + j) % DEMO.topAlbums.length],
      rank: j + 1,
      minutes: 330 - j * 40,
      plays: null,
    })),
  };
  month.topSong = month.rankings.songs[0];
  month.rankingCoverage = {
    songs: { abridged: true, hasMore: false },
    artists: { abridged: true, hasMore: false },
    albums: { abridged: true, hasMore: false },
  };
});
const older = structuredClone(DEMO);
older.year = 2025;
older.importedAt = "2025-12-03T00:00:00Z";
older.totals.minutes = 39500;
older.topArtists = [
  ...older.topArtists.slice(2),
  {
    id: "sample-older-artist",
    name: "Portishead",
    minutes: 3200,
    rank: 5,
    artwork: "",
  },
];
older.topSongs = older.topSongs.slice(3).map((s) => ({
  ...s,
  firstPlayed: s.firstPlayed.replace("2026", "2025"),
  lastPlayed: s.lastPlayed.replace("2026", "2025"),
}));
export const DEMO_HISTORY = [older];
export const DEMO_FRIEND = {
  ...structuredClone(DEMO),
  topArtists: [
    DEMO.topArtists[1],
    DEMO.topArtists[3],
    {
      id: "sample-friend-artist",
      name: "Beach House",
      minutes: 4000,
      artwork: "",
    },
    { id: "sample-friend-artist-2", name: "Björk", minutes: 3000, artwork: "" },
  ],
  topSongs: [
    DEMO.topSongs[1],
    {
      id: "sample-friend-song",
      name: "Space Song",
      artist: "Beach House",
      plays: 100,
      artwork: "",
    },
  ],
};
