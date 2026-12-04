import "./Mystery.css";
import { useState } from "react";
import { makeMystery } from "../../game.js";
import { format, MONTHS } from "../format.js";
export default function Mystery({ data }) {
  const [game, setGame] = useState(() => makeMystery(data));
  const [picked, setPicked] = useState([]);
  const won = picked.includes(game.answer.id),
    done = won || picked.length >= 3;
  const hint =
    picked.length === 0
      ? `It placed #${game.answer.rank} in your top-song list.`
      : picked.length === 1
        ? `A clue: it’s by ${game.answer.artist}.`
        : game.answer.peakMonth
          ? `Its biggest month was ${MONTHS[game.answer.peakMonth - 1]}.`
          : "Trust your soundtrack.";
  return (
    <div className="slide-layout">
      <div className="slide-copy">
        <p className="eyebrow">A QUICK PLOT TWIST</p>
        <h1 id="slide-heading" tabIndex={-1}>
          Know your
          <br />
          <em>own taste?</em>
        </h1>
        <p className="slide-description">
          One of your top songs.
          <br />
          Four choices. Three guesses.
          <br />
          The clues are all yours.
        </p>
        <div className="mystery-symbol" aria-hidden="true">
          ?
        </div>
      </div>
      <div className="mystery-card">
        <span className="eyebrow">YOUR PERSONAL MUSIC MYSTERY</span>
        <h2>You played this song {format(game.answer.plays)} times.</h2>
        <p>{hint}</p>
        <div className="game-options">
          {game.choices.map((song) => (
            <button
              key={song.id}
              className={`game-answer ${done && song.id === game.answer.id ? "correct" : picked.includes(song.id) ? "wrong" : ""}`}
              disabled={done || picked.includes(song.id)}
              onClick={() => setPicked((previous) => [...previous, song.id])}
            >
              {song.name}
            </button>
          ))}
        </div>
        <p className="game-result" role="status">
          {won
            ? `That’s the one. Solved in ${picked.length} ${picked.length === 1 ? "guess" : "guesses"}.`
            : done
              ? `It was ${game.answer.name}. There’s always the next mystery.`
              : "Pick a song to reveal your next clue."}
        </p>
        <button
          className="text-button"
          onClick={() => {
            setGame(makeMystery(data, game.answer.id));
            setPicked([]);
          }}
        >
          Deal another mystery
        </button>
      </div>
    </div>
  );
}
