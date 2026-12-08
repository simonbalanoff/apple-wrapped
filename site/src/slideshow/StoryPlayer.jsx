import { useEffect, useMemo, useRef, useState } from "react";
import { deriveStories } from "../../../extension/replay-model.js";
import { getSlides } from "./registry.js";
import "./slideshow.css";
import FitViewport from "../components/FitViewport.jsx";
import StoryAtmosphere from "./StoryAtmosphere.jsx";
import ChapterThread from "./ChapterThread.jsx";
import ThreadMark from "../components/ThreadMark.jsx";
import "./motion.css";
import { presentationFor } from "./presentation.js";
import "./scenes.css";
import "./palette.css";
import "./compact.css";
import "./storytelling.css";
import "./editorial.css";
import { backgroundSeed } from "../visuals/procedural-background.js";
import { buildListeningThread } from "../insights/listening-thread.js";
import ThreadContext, { threadContext } from "./ThreadContext.jsx";
import { beginSwipe, trackSwipe, finishSwipe } from "./gestures.js";
import { pagePacing } from "./pacing.js";
import PageOptions, { PageOptionsProvider } from "./PageOptions.jsx";

const isControl = (target) =>
  target instanceof Element &&
  !!target.closest(
    'button,a,input,select,textarea,summary,[data-story-interaction],[role="slider"],[contenteditable="true"]',
  );
export default function StoryPlayer({
  data,
  onExit,
  notify,
  initialSlide = 0,
}) {
  const thread = useMemo(() => buildListeningThread(data), [data]);
  const [threadMonth, setThreadMonth] = useState(
    thread.peak?.month || thread.points[0]?.month || 1,
  );
  const [threadReturn, setThreadReturn] = useState(null);
  const stories = useMemo(() => deriveStories(data), [data]);
  const slides = useMemo(() => getSlides({ data, stories }), [data, stories]);
  const [index, setIndex] = useState(() =>
    Math.max(0, Math.min(initialSlide, slides.length - 1)),
  );
  const [autoplay, setAutoplay] = useState(false),
    [elapsed, setElapsed] = useState(0),
    [hidden, setHidden] = useState(false);
  const [direction, setDirection] = useState(1);
  const [frameQuiet, setFrameQuiet] = useState(false);
  const idleTimer = useRef(null);
  const wakeFrame = () => {
    setFrameQuiet(false);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setFrameQuiet(true), 3200);
  };
  useEffect(() => {
    wakeFrame();
    return () => clearTimeout(idleTimer.current);
  }, [index]);
  const heading = useRef(null),
    touch = useRef(null),
    firstRender = useRef(true);
  const slide = slides[index],
    Page = slide.component;
  const presentation = presentationFor(slide.id);
  const threadNote = threadContext(slide, data, thread, threadMonth);
  const pacing = pagePacing(slide.id);
  const duration = pacing.duration;
  const waitingForInteraction = pacing.waitForInteraction || slide.interactive;
  const playing = autoplay && !hidden && !waitingForInteraction;
  const jump = (next) => {
    const bounded = Math.max(0, Math.min(slides.length - 1, next));
    setDirection(bounded < index ? -1 : 1);
    setIndex(bounded);
    setElapsed(0);
  };
  const move = (delta) => jump(index + delta);
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now(),
        delta = now - last;
      last = now;
      setElapsed((previous) => Math.min(duration, previous + delta));
    }, 100);
    return () => clearInterval(timer);
  }, [playing, index, duration]);
  useEffect(() => {
    if (elapsed < duration) return;
    if (index < slides.length - 1) {
      setDirection(1);
      setIndex((current) => current + 1);
      setElapsed(0);
    } else setAutoplay(false);
  }, [elapsed, index, slides.length, duration]);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (heading.current) heading.current.scrollTop = 0;
    // Keep autoplay from moving focus while the visitor is using controls.
    if (!autoplay) {
      heading.current?.querySelector("h1")?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }
  }, [index]);
  useEffect(() => {
    const onKey = (event) => {
      if (document.querySelector("dialog[open]")) return;
      if (event.key === "Escape") {
        onExit();
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (
        event.target instanceof Element &&
        event.target.closest(
          'input,select,textarea,[role="slider"],[contenteditable="true"]',
        )
      )
        return;
      if (event.key === " " && isControl(event.target)) return;
      if (
        [
          "ArrowRight",
          "ArrowDown",
          "ArrowLeft",
          "ArrowUp",
          "Home",
          "End",
          " ",
        ].includes(event.key)
      )
        event.preventDefault();
      if (["ArrowRight", "ArrowDown"].includes(event.key)) move(1);
      if (["ArrowLeft", "ArrowUp"].includes(event.key)) move(-1);
      if (event.key === "Home") jump(0);
      if (event.key === "End") jump(slides.length - 1);
      if (event.key === " ") setAutoplay((value) => !value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slides.length, onExit, index]);
  return (
    <PageOptionsProvider>
      <main
        className={`story-player theme-${slide.theme}${hidden ? " motion-paused" : ""}`}
        data-scene={slide.id}
        data-surface={presentation.surface}
        data-palette={presentation.palette}
        data-mode="recap"
        data-frame={frameQuiet ? "quiet" : "active"}
        onPointerMove={wakeFrame}
        onPointerDown={wakeFrame}
        onKeyDownCapture={wakeFrame}
        onFocusCapture={wakeFrame}
        style={{ "--page-direction": direction }}
        aria-label={`Your ${data.year} Apple Wrapped`}
      >
        <StoryAtmosphere
          scene={slide.id}
          palette={presentation.palette}
          seed={backgroundSeed(data)}
        />
        <header className="story-header">
          <button
            className="story-brand"
            onClick={onExit}
            aria-label="Apple Wrapped, back to setup"
          >
            <ThreadMark />
            Apple Wrapped<span>.</span>
            {data.demo && <span className="mobile-sample">Sample recap</span>}
          </button>
          <div>
            {data.demo && <span className="sample-badge">SAMPLE DATA</span>}
            <span className="story-chapter">{slide.chapter}</span>
            <PageOptions
              data={data}
              slide={slide}
              title={slide.label}
              onOpen={() => setAutoplay(false)}
            />
            <button
              className="close-story"
              onClick={onExit}
              aria-label="Close slideshow"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="m7 7 10 10M17 7 7 17" />
              </svg>
            </button>
          </div>
        </header>
        <nav className="story-progress" aria-label="Story pages">
          {slides.map((item, i) => (
            <button
              key={item.id}
              aria-label={`Page ${i + 1}: ${item.label}`}
              aria-current={index === i ? "step" : undefined}
              onClick={() => jump(i)}
            >
              <span className="progress-track">
                <span
                  style={{
                    width: `${i < index ? 100 : i === index ? (autoplay && !waitingForInteraction ? (elapsed / duration) * 100 : 100) : 0}%`,
                  }}
                />
              </span>
            </button>
          ))}
        </nav>
        <section
          ref={heading}
          className="story-stage"
          aria-roledescription="carousel"
          aria-label="Your listening story"
          onFocusCapture={(event) => {
            if (isControl(event.target)) setAutoplay(false);
          }}
          onClickCapture={(event) => {
            if (isControl(event.target)) setAutoplay(false);
          }}
          onTouchStart={(event) => {
            touch.current = isControl(event.target)
              ? null
              : beginSwipe(event, window.innerWidth, performance.now());
            if (touch.current) setAutoplay(false);
          }}
          onTouchMove={(event) => {
            touch.current = trackSwipe(touch.current, event);
          }}
          onTouchCancel={() => {
            touch.current = null;
          }}
          onTouchEnd={(event) => {
            const delta = finishSwipe(touch.current, event, performance.now());
            touch.current = null;
            if (delta) move(delta);
          }}
        >
          {index > 0 &&
            (slides[index - 1].chapter !== slide.chapter ||
              slide.id === "lineup") && (
              <ChapterThread
                key={slide.id}
                thread={thread}
                months={threadNote.months}
              />
            )}
          <FitViewport key={slide.id}>
            <div
              className="slide-enter"
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${slides.length}: ${slide.label}`}
            >
              <Page
                data={data}
                category={slide.category}
                stories={stories}
                notify={notify}
                fact={slide.fact}
                copy={slide.copy}
                leadIn={slide.leadIn}
                threadMonth={threadMonth}
                onThreadMonth={setThreadMonth}
                onPause={() => setAutoplay(false)}
                onReturnToStory={
                  threadReturn !== null
                    ? () => {
                        jump(threadReturn);
                        setThreadReturn(null);
                      }
                    : null
                }
                returnLabel={
                  threadReturn !== null ? slides[threadReturn]?.label : null
                }
              />
            </div>
          </FitViewport>
        </section>
        <footer className="story-controls">
          <div className="story-pagination">
            <span aria-live={autoplay ? "off" : "polite"}>
              {String(index + 1).padStart(2, "0")}{" "}
              <span>/ {String(slides.length).padStart(2, "0")}</span>
            </span>
            {thread.eligible && !["opening", "thread"].includes(slide.id) ? (
              <ThreadContext
                thread={thread}
                context={threadNote}
                onOpen={() => {
                  setThreadReturn(index);
                  setThreadMonth(threadNote.months[0] || threadMonth);
                  setAutoplay(false);
                  jump(slides.findIndex((item) => item.id === "thread"));
                }}
              />
            ) : (
              <span className="page-label">{slide.chapter || slide.label}</span>
            )}
          </div>
          <div className="playback">
            <button
              className="autoplay-button"
              aria-pressed={autoplay}
              title={
                autoplay
                  ? "Pause autoplay (Space)"
                  : "Play automatically (Space)"
              }
              onClick={() => {
                if (index === slides.length - 1 && elapsed >= duration) jump(0);
                setAutoplay((value) => !value);
              }}
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                aria-hidden="true"
                fill="currentColor"
              >
                {autoplay ? (
                  <path d="M7 5h4v14H7zm6 0h4v14h-4z" />
                ) : (
                  <path d="m8 5 11 7-11 7z" />
                )}
              </svg>
              <span className="visually-hidden">
                {autoplay ? "Pause autoplay" : "Play automatically"}
              </span>
            </button>
            <button
              className="nav-button previous-button"
              aria-label="Previous page"
              disabled={index === 0}
              onClick={() => move(-1)}
            >
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path d="m14 6-6 6 6 6" />
              </svg>
              <span>Previous</span>
            </button>
            {index === slides.length - 1 ? (
              <button
                className="nav-button next-button"
                onClick={() => {
                  jump(0);
                  setAutoplay(false);
                }}
              >
                Watch again
              </button>
            ) : (
              <button
                className="nav-button next-button"
                aria-label="Next page"
                title={
                  slide.nextLabel ? `Up next: ${slide.nextLabel}` : undefined
                }
                onClick={() => move(1)}
              >
                Next{" "}
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path d="m10 6 6 6-6 6" />
                </svg>
              </button>
            )}
          </div>
        </footer>
        <p
          className={
            waitingForInteraction && autoplay
              ? "keyboard-help"
              : "visually-hidden"
          }
        >
          {waitingForInteraction && autoplay && !playing
            ? "Take your time here. Choose Next when you’re ready."
            : "Use arrow keys or swipe. Space plays or pauses."}
        </p>
      </main>
    </PageOptionsProvider>
  );
}
