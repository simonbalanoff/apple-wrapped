export function streakGrid(days) {
  const count = Number.isSafeInteger(days) && days > 0 ? days : 0;
  const columns = Math.max(1, Math.ceil(Math.sqrt(count * 1.35)));
  // Invalid imports must not lock the browser by allocating millions of nodes.
  // Large totals stay visible as text; they are never drawn as a smaller streak.
  return {
    count,
    columns,
    rows: Math.ceil(count / columns),
    drawable: count > 0 && count <= 10000,
  };
}
