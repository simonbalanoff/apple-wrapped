import "./Opening.css";
export default function Opening({ data }) {
  return (
    <div className="slide-layout opening-layout">
      <div className="slide-copy">
        <p className="eyebrow">A SOUNDTRACK ONLY YOU COULD MAKE</p>
        <h1 id="slide-heading" tabIndex={-1}>
          This year,
          <br />
          you were
          <br />
          <em>the moment.</em>
        </h1>
        <p className="slide-description">
          Every new discovery. Every old favorite.
          <br />
          Every “just one more time.” Let’s relive it.
        </p>
      </div>
      <div className="year-art" aria-hidden="true">
        <div className="year-orbit" />
        <strong>
          {String(data.year).slice(0, 2)}
          <br />
          <i>{String(data.year).slice(2)}</i>
        </strong>
        <span className="art-sticker">
          PRESS PLAY
          <br />
          ON YOUR YEAR
        </span>
      </div>
    </div>
  );
}
