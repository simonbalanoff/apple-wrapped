import ThreadGraphic from "./visuals/ThreadGraphic.jsx";
import "./ChapterThread.css";

// A chapter change briefly retraces the person's real listening curve. It stays
// behind the story and never adds another interactive chart or blocks input.
export default function ChapterThread({ thread, months = [] }) {
  if (!thread.eligible) return null;
  return (
    <div className="chapter-thread" aria-hidden="true">
      <ThreadGraphic thread={thread} miniature highlighted={months} />
    </div>
  );
}
