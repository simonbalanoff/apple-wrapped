import { useEffect, useRef } from "react";
import { createProceduralBackground } from "./procedural-background.js";
import "./ProceduralBackground.css";

export default function ProceduralBackground({
  scene = "home",
  seed = 0,
  palette = "violet",
}) {
  const canvas = useRef(null),
    renderer = useRef(null);
  useEffect(() => {
    const element = canvas.current;
    element.dataset.renderer = "fallback";
    renderer.current = createProceduralBackground(element, { scene, seed });
    return () => {
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);
  useEffect(() => {
    renderer.current?.update({ scene, seed });
  }, [scene, seed, palette]);
  return (
    <canvas
      ref={canvas}
      className="procedural-background"
      data-renderer="fallback"
      aria-hidden="true"
    />
  );
}
