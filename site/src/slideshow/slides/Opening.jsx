import "./Opening.css";
export default function Opening({ data }) {
  return (
    <div className="opening-layout">
      <p className="eyebrow">Your Apple Wrapped</p>
      <div className="replay-year" aria-hidden="true">
        {data.year}
      </div>
      <h1 id="slide-heading" tabIndex={-1}>
        Your music.
        <br />
        Your year.
      </h1>
      <p className="slide-description">
        A little time to look back at what you loved.
      </p>
    </div>
  );
}
