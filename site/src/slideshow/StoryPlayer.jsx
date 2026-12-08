import { useEffect, useMemo, useRef, useState } from "react";
import { deriveStories } from "../../../extension/replay-model.js";
import { getSlides, getExploreSlides } from "./registry.js";
import "./slideshow.css";
import FitViewport from "../components/FitViewport.jsx";
import { DEMO_HISTORY } from "../demo.js";
import StoryAtmosphere from "./StoryAtmosphere.jsx";
import "./motion.css";
import { presentationFor } from "./presentation.js";
import "./scenes.css";
import "./palette.css";
import "./compact.css";
import "./storytelling.css";
import ExploreMenu from "./ExploreMenu.jsx";
import { useCompactViewport } from "./useCompactViewport.js";
import PageOptions, { PageOptionsProvider } from "./PageOptions.jsx";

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
  initialExplore = false,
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
  const exploreSlides = useMemo(
    () => getExploreSlides({ data, stories, plan, history }),
    [data, stories, plan, history],
  );
  const [exploreIndex, setExploreIndex] = useState(
    initialExplore && exploreSlides.length
      ? Math.min(initialSlide, exploreSlides.length - 1)
      : null,
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const exploring = exploreIndex !== null;
  const [index, setIndex] = useState(() =>
    Math.max(0, Math.min(initialSlide, slides.length - 1)),
  );
  const [autoplay, setAutoplay] = useState(false),
    [elapsed, setElapsed] = useState(0),
    [hidden, setHidden] = useState(false);
  const [direction, setDirection] = useState(1);
  const heading = useRef(null),
    touch = useRef(null),
    firstRender = useRef(true);
  const activeSlides = exploring ? exploreSlides : slides;
  const activeIndex = exploring
    ? Math.min(exploreIndex, exploreSlides.length - 1)
    : index;
  const slide = activeSlides[activeIndex],
    Page = slide.component;
  const presentation = presentationFor(slide.id);
  const compact = useCompactViewport();
  const waitingForInteraction =
    slide.interactive ||
    (slide.id === "yearbook" &&
      compact &&
      data.months.filter((month) => month.topSong?.name).length > 6);
  const playing =
    autoplay && !hidden && !exploring && !menuOpen && !waitingForInteraction;
  const jump = (next) => {
    const bounded = Math.max(0, Math.min(activeSlides.length - 1, next));
    setDirection(bounded < activeIndex ? -1 : 1);
    if (exploring) setExploreIndex(bounded);
    else setIndex(bounded);
    setElapsed(0);
  };
  const move = (delta) => jump(activeIndex + delta);
  const openMenu = () => {
    setAutoplay(false);
    setMenuOpen(true);
  };
  const returnToRecap = () => {
    setExploreIndex(null);
    setAutoplay(false);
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
  }, [playing, activeIndex]);
  useEffect(() => {
    if (elapsed < DURATION || exploring || menuOpen) return;
    if (index < slides.length - 1) {
      setDirection(1);
      setIndex((current) => current + 1);
      setElapsed(0);
    } else setAutoplay(false);
  }, [elapsed, index, slides.length, exploring, menuOpen]);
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
  }, [activeIndex, exploring, autoplay]);
  useEffect(() => {
    const onKey = (event) => {
      if (document.querySelector("dialog[open]")) return;
      if (event.key === "Escape") {
        if (exploring) returnToRecap();
        else onExit();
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
      if (event.key === "End") jump(activeSlides.length - 1);
      if (event.key === " " && !exploring) setAutoplay((value) => !value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeSlides.length, onExit, activeIndex, exploring]);
  return (
    <PageOptionsProvider>
      <main
        className={`story-player theme-${slide.theme}${hidden ? " motion-paused" : ""}`}
        data-scene={slide.id}
        data-surface={presentation.surface}
        data-palette={presentation.palette}
        data-mode={exploring ? "explore" : "recap"}
        style={{ "--page-direction": direction }}
        aria-label={`Your ${data.year} Apple Wrapped`}
      >
        <StoryAtmosphere scene={slide.id} variant={presentation.atmosphere} />
        <header className="story-header">
          <button
            className="story-brand"
            onClick={onExit}
            aria-label="Apple Wrapped, back to setup"
          >
            Apple Wrapped<span>.</span>
            {data.demo && <span className="mobile-sample">Sample recap</span>}
          </button>
          <div>
            {data.demo && <span className="sample-badge">SAMPLE DATA</span>}
            <span className="story-year">{data.year}</span>
            {exploreSlides.length > 0 && (
              <button
                className="explore-trigger"
                onClick={exploring ? returnToRecap : openMenu}
              >
                {exploring ? "Back to recap" : "Explore stats"}
              </button>
            )}
            <PageOptions
              data={data}
              title={slide.label}
              onOpen={() => setAutoplay(false)}
              onBrowse={exploring ? openMenu : null}
              notify={notify}
            />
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
          {activeSlides.map((item, i) => (
            <button
              key={item.id}
              aria-label={`Page ${i + 1}: ${item.label}`}
              aria-current={activeIndex === i ? "step" : undefined}
              onClick={() => jump(i)}
            >
              <span className="progress-track">
                <span
                  style={{
                    width: `${i < activeIndex ? 100 : i === activeIndex ? (autoplay ? (elapsed / DURATION) * 100 : 100) : 0}%`,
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
              aria-label={`${activeIndex + 1} of ${activeSlides.length}: ${slide.label}`}
            >
              <Page
                data={data}
                category={slide.category}
                stories={stories}
                notify={notify}
                fact={slide.fact}
                copy={slide.copy}
                generationSource={slide.generationSource}
                leadIn={slide.leadIn}
                history={data.demo ? DEMO_HISTORY : history}
                friend={friend}
                onFriend={onFriend}
                onExplore={exploreSlides.length ? openMenu : null}
              />
            </div>
          </FitViewport>
        </section>
        <footer className="story-controls">
          <div className="story-pagination">
            <span aria-live={autoplay ? "off" : "polite"}>
              {String(activeIndex + 1).padStart(2, "0")}{" "}
              <span>/ {String(activeSlides.length).padStart(2, "0")}</span>
            </span>
            <span className="page-label">{slide.chapter || slide.label}</span>
          </div>
          <div className="playback">
            {!exploring && (
              <>
                <button
                  className="autoplay-button"
                  aria-pressed={autoplay}
                  onClick={() => {
                    if (index === slides.length - 1 && elapsed >= DURATION)
                      jump(0);
                    setAutoplay((value) => !value);
                  }}
                >
                  {autoplay ? "Pause autoplay" : "Play automatically"}
                </button>
              </>
            )}
            <button
              className="nav-button"
              disabled={activeIndex === 0}
              onClick={() => move(-1)}
            >
              Previous
            </button>
            {activeIndex === activeSlides.length - 1 ? (
              <button
                className="nav-button next-button"
                onClick={() => {
                  if (exploring) returnToRecap();
                  else jump(0);
                  setAutoplay(false);
                }}
              >
                {exploring ? "Back to recap" : "Watch again"}
              </button>
            ) : (
              <button
                className="nav-button next-button"
                title={
                  slide.nextLabel ? `Up next: ${slide.nextLabel}` : undefined
                }
                onClick={() => move(1)}
              >
                Next page
              </button>
            )}
          </div>
        </footer>
        <p className="keyboard-help">
          {!exploring && slide.nextLabel && (
            <span className="next-story">
              Up next · {slide.nextLabel}
              <span aria-hidden="true"> / </span>
            </span>
          )}
          {waitingForInteraction && autoplay && !playing
            ? "Take your time here. Choose Next page when you’re ready."
            : exploring
              ? "Use arrow keys or swipe. Escape returns to your recap."
              : "Use arrow keys or swipe. Space plays or pauses."}
        </p>
        {menuOpen && (
          <ExploreMenu
            pages={exploreSlides}
            onClose={() => setMenuOpen(false)}
            onSelect={(next) => {
              setExploreIndex(next);
              setMenuOpen(false);
              setAutoplay(false);
              setElapsed(0);
            }}
          />
        )}
      </main>
    </PageOptionsProvider>
  );
}
