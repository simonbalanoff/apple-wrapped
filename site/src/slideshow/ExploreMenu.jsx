import { useEffect, useRef, useState } from "react";
import { Pager } from "../insights/components.jsx";
import FitViewport from "../components/FitViewport.jsx";
import "./ExploreMenu.css";

export default function ExploreMenu({ pages, onSelect, onClose }) {
  const ref = useRef(null);
  const [tab, setTab] = useState("stats"),
    [page, setPage] = useState(0);
  const choices = pages
    .map((item, index) => ({ ...item, index }))
    .filter((item) => (tab === "stats" ? !item.highlight : item.highlight));
  const visible = choices.slice(page * 8, page * 8 + 8);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="explore-dialog"
      onCancel={onClose}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}
      aria-labelledby="explore-heading"
    >
      <FitViewport>
        <div className="explore-content">
          <div className="explore-heading">
            <div>
              <p className="eyebrow">Your year, a little closer</p>
              <h2 id="explore-heading">Explore your stats</h2>
            </div>
            <button className="text-button" onClick={onClose}>
              Close
            </button>
          </div>
          <p className="explore-intro">
            Pick a page. Your place in the recap stays put.
          </p>
          <div className="explore-tabs" aria-label="Explore sections">
            <button
              aria-pressed={tab === "stats"}
              onClick={() => {
                setTab("stats");
                setPage(0);
              }}
            >
              Stats
            </button>
            <button
              aria-pressed={tab === "stories"}
              onClick={() => {
                setTab("stories");
                setPage(0);
              }}
            >
              More stories
            </button>
          </div>
          <div className="explore-grid">
            {visible.map((item) => (
              <button key={item.id} onClick={() => onSelect(item.index)}>
                <strong>{item.label}</strong>
                <span>
                  {item.highlight ? "Extra story" : "Take a closer look"}
                </span>
              </button>
            ))}
          </div>
          <Pager
            page={page}
            pages={Math.ceil(choices.length / 8)}
            onChange={setPage}
            label="Explore pages"
          />
        </div>
      </FitViewport>
    </dialog>
  );
}
