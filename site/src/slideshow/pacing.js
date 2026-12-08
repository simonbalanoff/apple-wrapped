const FAVORITES = new Set(["song", "artists", "albums", "genres", "playlists"]);
export function pagePacing(id) {
  if (["thread", "yearbook", "lineup"].includes(id))
    return { duration: 9000, waitForInteraction: true };
  if (FAVORITES.has(id)) return { duration: 11000, waitForInteraction: false };
  return {
    duration: id === "opening" ? 6500 : id === "showdown" ? 10500 : 9000,
    waitForInteraction: false,
  };
}
