import { useEffect, useState } from "react";
import { usePageActions } from "../PageOptions.jsx";
import "./Lineup.css";
import RecapPoster from "./RecapPoster.jsx";
import { saveLineup } from "../../share.js";
export default function Lineup({ data, leadIn, onPause }) {
  const [downloadStatus, setDownloadStatus] = useState("idle");
  const downloading = downloadStatus === "preparing";
  useEffect(() => {
    if (downloadStatus !== "saved") return;
    const timer = setTimeout(() => setDownloadStatus("idle"), 4000);
    return () => clearTimeout(timer);
  }, [downloadStatus]);
  const downloadCard = async (side = "both") => {
    if (downloading) return;
    setDownloadStatus("preparing");
    try {
      await saveLineup(data, { side });
      setDownloadStatus("saved");
      return true;
    } catch {
      setDownloadStatus("error");
      return false;
    }
  };
  usePageActions({
    save: ["both", "front", "back"].map((side) => ({
      label:
        side === "both"
          ? "Download card"
          : `${side === "front" ? "Front" : "Back"} only`,
      detail: side === "both" ? "Front + back · PNG" : "PNG image",
      run: async () => {
        if (!(await downloadCard(side))) throw Error("Download failed");
      },
    })),
  });
  return (
    <div className="lineup-layout">
      <div className="lineup-copy">
        <p className="eyebrow">
          {leadIn || `Your Apple Wrapped · ${data.year}`}
        </p>
        <h1 id="slide-heading" tabIndex={-1}>
          Your year,
          <br /> worth keeping.
        </h1>
        <p className="slide-description">
          {data.topArtists.find((artist) => artist.name)?.name ? (
            <>
              <strong>
                {data.topArtists.find((artist) => artist.name).name}
              </strong>{" "}
              at the top.
              <br />
            </>
          ) : null}
          Your favorites, together in one card.
        </p>
      </div>
      <RecapPoster
        data={data}
        onPause={onPause}
        onDownload={() => downloadCard()}
        downloading={downloading}
        downloadStatus={downloadStatus}
      />
    </div>
  );
}
