// A swipe begins on open slide space. Controls keep their own drag/tap gestures.
export function beginSwipe(event, width, now) {
  if (event.touches.length !== 1) return null;
  const touch = event.touches[0];
  if (touch.clientX < 24 || touch.clientX > width - 24) return null;
  return {
    id: touch.identifier,
    x: touch.clientX,
    y: touch.clientY,
    width,
    at: now,
  };
}
export function trackSwipe(gesture, event) {
  if (!gesture || event.touches.length !== 1) return null;
  const touch = event.touches[0];
  if (touch.identifier !== gesture.id) return null;
  const dx = touch.clientX - gesture.x,
    dy = touch.clientY - gesture.y;
  return Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx) * 1.1
    ? null
    : gesture;
}
export function finishSwipe(gesture, event, now) {
  if (!gesture || event.touches.length || now - gesture.at > 1200) return 0;
  const touch = Array.from(event.changedTouches).find(
    (item) => item.identifier === gesture.id,
  );
  if (!touch) return 0;
  const dx = touch.clientX - gesture.x,
    dy = touch.clientY - gesture.y;
  const threshold = Math.max(48, Math.min(80, gesture.width * 0.18));
  return Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy) * 1.6
    ? dx < 0
      ? 1
      : -1
    : 0;
}
