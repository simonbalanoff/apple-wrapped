import { useEffect, useState } from "react";
import { usePageActions } from "../PageOptions.jsx";
import "./Lineup.css";
import RecapPoster from "./RecapPoster.jsx";
import { saveLineup } from "../../share.js";
export default function Lineup({ data, leadIn }) {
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
    } catch {
      setDownloadStatus("error");
    }
  };
  usePageActions({
    save: ["both", "front", "back"].map((side) => ({
      label:
        side === "both"
          ? "Download both sides (PNG)"
          : `Download card ${side} (PNG)`,
      run: () => downloadCard(side),
    })),
  });
  return (
    <div className="lineup-layout">
      <div className="lineup-copy">
        <p className="eyebrow">
          {leadIn || `Your Apple Wrapped · ${data.year}`}
        </p>
        <h1 id="slide-heading" tabIndex={-1}>
          Same time
          <br /> next year?
        </h1>
        <p className="slide-description">
          Your year. Your collectible.
          <br />
          Front and back, in one image.
        </p>
      </div>
      <RecapPoster
        data={data}
        onDownload={() => downloadCard()}
        downloading={downloading}
        downloadStatus={downloadStatus}
      />
    </div>
  );
}
