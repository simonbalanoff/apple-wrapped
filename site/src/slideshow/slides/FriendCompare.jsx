import { useState } from "react";
import { compareRankings } from "../../insights/music.js";
import { FilePicker, Metrics, Evidence } from "../../insights/components.jsx";
import { exportReplay } from "../../library.js";
import { DEMO_FRIEND } from "../../demo.js";
import "./Insights.css";
export default function FriendCompare({
  data,
  friend = null,
  onFriend = () => {},
}) {
  const [answer, setAnswer] = useState(null),
    [quiz, setQuiz] = useState(false);
  const compatible =
    friend && friend.year === data.year && friend.demo === data.demo;
  const result = compatible ? compareRankings(data, friend, "artists") : null;
  const songs = compatible ? compareRankings(data, friend, "songs") : null;
  const options =
    result?.shared.length &&
    result.onlyFirst.length + result.onlySecond.length >= 3
      ? [
          result.shared[0],
          ...[...result.onlyFirst, ...result.onlySecond].slice(0, 3),
        ].sort((a, b) => a.name.localeCompare(b.name))
      : [];
  return (
    <div className="slide-layout insight-layout">
      <div className="slide-copy">
        <p className="eyebrow">Better with a friend</p>
        <h1 id="slide-heading" tabIndex={-1}>
          {result
            ? "Find your common ground."
            : "Same year. Different soundtracks."}
        </h1>
        <p className="slide-description">
          {result
            ? "Compare the favorites in your two Replay imports."
            : "Save your recap file, swap with a friend, and bring theirs here. The comparison stays in this browser."}
        </p>
        {result && (
          <Metrics
            items={[
              {
                value: result.shared.length,
                label: "shared artists in your returned top 20",
              },
              {
                value: songs.shared.length,
                label: "shared songs in your returned top 20",
              },
            ]}
          />
        )}
        {friend && !compatible && (
          <p className="small-note">
            Your saved comparison is for a different year or a sample recap.
            Choose a {data.year}
            {data.demo ? " sample" : ""} file.
          </p>
        )}
        <div className="insight-actions">
          <button
            className="button story-action"
            onClick={() => exportReplay(data)}
          >
            Save my recap file
          </button>
          <FilePicker
            label={
              result ? "Choose a different friend" : "Open a friend’s recap"
            }
            onRead={(value) => {
              if (value.year !== data.year || value.demo !== data.demo)
                throw Error(
                  `Choose a ${data.year}${data.demo ? " sample" : " personal"} recap to compare the same year.`,
                );
              onFriend(value);
              setAnswer(null);
              setQuiz(false);
            }}
          />
          {data.demo && !result && (
            <button
              className="text-button"
              onClick={() => onFriend(DEMO_FRIEND)}
            >
              Try a sample comparison
            </button>
          )}
          {friend && (
            <button
              className="text-button"
              onClick={() => {
                onFriend(null);
                setQuiz(false);
                setAnswer(null);
              }}
            >
              Remove friend’s recap
            </button>
          )}
        </div>
        <Evidence>
          Matches up to 20 returned artists and songs per person, using exact
          artist names and catalog song IDs or exact title/credit pairs. These
          are matches in two limited lists, not a score of your overall
          compatibility. Recap files contain listening statistics and favorites;
          share yours with someone you choose.
        </Evidence>
      </div>
      <div className="comparison-panel friend-panel">
        {result ? (
          <>
            <div className="comparison-title">
              <h2>{quiz ? "A quick question" : "Your shared favorites"}</h2>
              {options.length > 0 && (
                <button
                  className="text-button"
                  onClick={() => {
                    setQuiz((v) => !v);
                    setAnswer(null);
                  }}
                >
                  {quiz ? "Show comparison" : "Quiz me"}
                </button>
              )}
            </div>
            {quiz ? (
              <>
                <p>Which artist appears in both your returned lists?</p>
                <div className="friend-quiz">
                  {options.map((a, i) => (
                    <button
                      key={i}
                      aria-pressed={answer === a.name}
                      disabled={answer !== null}
                      onClick={() => setAnswer(a.name)}
                    >
                      {a.name}
                    </button>
                  ))}
                </div>
                {answer !== null && (
                  <p role="status">
                    {answer === result.shared[0].name
                      ? "You got it."
                      : `The shared artist was ${result.shared[0].name}.`}
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="shared-artists">
                  {result.shared
                    .slice(0, 5)
                    .map((a) => a.name)
                    .join(" · ") ||
                    "No exact artist matches in these returned lists."}
                </p>
                <h2>One to swap</h2>
                <p>
                  {songs.onlyFirst[0]
                    ? `Your pick: ${songs.onlyFirst[0].name} — ${songs.onlyFirst[0].artist}`
                    : "No exclusive song found in your returned list."}
                </p>
                <p>
                  {songs.onlySecond[0]
                    ? `Their pick: ${songs.onlySecond[0].name} — ${songs.onlySecond[0].artist}`
                    : "No exclusive song found in their returned list."}
                </p>
                <span className="small-note">
                  Absent from the other returned list doesn’t mean unheard.
                </span>
              </>
            )}
          </>
        ) : (
          <div className="friend-orbits" aria-hidden="true">
            <span>You</span>
            <span>A friend</span>
          </div>
        )}
      </div>
    </div>
  );
}
