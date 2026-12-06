import { useEffect, useMemo, useRef, useState } from "react";
import { deriveStories } from "../../../extension/replay-model.js";
import { getSlides } from "./registry.js";
import "./slideshow.css";
import FitViewport from "../components/FitViewport.jsx";
import { DEMO_HISTORY } from "../demo.js";

const DURATION = 9000;
const isControl = (target) =>
  target instanceof Element &&
  !!target.closest(
    'button,a,input,select,textarea,summary,[contenteditable="true"]',
  );
export default function StoryPlayer({
  data,
  onExit,
  notify,
  initialSlide = 0,
  plan = null,
  history = [],
  friend = null,
  onFriend,
}) {
  const stories = useMemo(() => deriveStories(data), [data]);
  const slides = useMemo(
    () => getSlides({ data, stories, plan, history }),
    [data, stories, plan, history],
  );
  const [index, setIndex] = useState(() =>
    Math.max(0, Math.min(initialSlide, slides.length - 1)),
  );
  const [autoplay, setAutoplay] = useState(false),
    [elapsed, setElapsed] = useState(0),
    [hidden, setHidden] = useState(false);
  const heading = useRef(null),
    touch = useRef(null),
    firstRender = useRef(true);
  const slide = slides[index],
    Page = slide.component;
  const playing = autoplay && !hidden && !slide.interactive;
  const move = (delta) => {
    setIndex((current) =>
      Math.max(0, Math.min(slides.length - 1, current + delta)),
    );
    setElapsed(0);
  };
  const jump = (next) => {
    setIndex(next);
    setElapsed(0);
  };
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
      setElapsed((previous) => Math.min(DURATION, previous + delta));
    }, 100);
    return () => clearInterval(timer);
  }, [playing, index]);
  useEffect(() => {
    if (elapsed < DURATION) return;
    if (index < slides.length - 1) {
      setIndex((current) => current + 1);
      setElapsed(0);
    } else setAutoplay(false);
  }, [elapsed, index, slides.length]);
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
  }, [index, autoplay]);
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
        event.target.closest('input,select,textarea,[contenteditable="true"]')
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
  }, [slides.length, onExit]);
  return (
    <main
      className={`story-player theme-${slide.theme}`}
      aria-label={`Your ${data.year} Apple Wrapped`}
    >
      <header className="story-header">
        <button
          className="story-brand"
          onClick={onExit}
          aria-label="Apple Wrapped, back to setup"
        >
          Apple Wrapped<span>.</span>
        </button>
        <div>
          {data.demo && <span className="sample-badge">SAMPLE DATA</span>}
          <span className="story-year">{data.year}</span>
          <button
            className="close-story"
            onClick={onExit}
            aria-label="Close slideshow"
          >
            ×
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
                  width: `${i < index ? 100 : i === index ? (autoplay ? (elapsed / DURATION) * 100 : 100) : 0}%`,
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
          const point = event.touches[0];
          touch.current = isControl(event.target)
            ? null
            : { x: point.clientX, y: point.clientY };
        }}
        onTouchEnd={(event) => {
          if (!touch.current) return;
          const point = event.changedTouches[0],
            dx = point.clientX - touch.current.x,
            dy = point.clientY - touch.current.y;
          touch.current = null;
          if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5)
            move(dx < 0 ? 1 : -1);
        }}
      >
        <FitViewport key={slide.id}>
          <div
            className="slide-enter"
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${slides.length}: ${slide.label}`}
          >
            <Page
              data={data}
              stories={stories}
              notify={notify}
              fact={slide.fact}
              copy={slide.copy}
              generationSource={slide.generationSource}
              history={data.demo ? DEMO_HISTORY : history}
              friend={friend}
              onFriend={onFriend}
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
          <span className="page-label">{slide.label}</span>
        </div>
        <div className="playback">
          <button
            className="autoplay-button"
            aria-pressed={autoplay}
            onClick={() => {
              if (index === slides.length - 1 && elapsed >= DURATION) jump(0);
              setAutoplay((value) => !value);
            }}
          >
            {autoplay ? "Pause autoplay" : "Play automatically"}
          </button>
          <button
            className="nav-button"
            disabled={index === 0}
            onClick={() => move(-1)}
          >
            Previous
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
            <button className="nav-button next-button" onClick={() => move(1)}>
              Next page
            </button>
          )}
        </div>
      </footer>
      <p className="keyboard-help">
        {slide.interactive && autoplay
          ? "Take your time here. Choose Next page when you’re ready."
          : "Use arrow keys or swipe to explore. Space toggles autoplay. Escape returns to setup."}
      </p>
    </main>
  );
}
