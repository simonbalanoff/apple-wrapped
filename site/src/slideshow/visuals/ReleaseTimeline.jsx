import Cover from "../../components/Cover.jsx";
export default function ReleaseTimeline({ fact }) {
  return (
    <ol className="highlight-tracks release-timeline">
      {fact.visual.songs.map((song, index) => (
        <li key={index}>
          <Cover item={song} />
          <div>
            <span>
              {index === 0 ? "Oldest dated favorite" : "Newest dated favorite"}
            </span>
            <strong>{song.name}</strong>
            <span>{song.artist}</span>
          </div>
          <span className="release-year">{song.releaseDate?.slice(0, 4)}</span>
        </li>
      ))}
    </ol>
  );
}
