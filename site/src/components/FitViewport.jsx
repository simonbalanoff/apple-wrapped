import { useLayoutEffect, useRef, useState } from "react";
import "./FitViewport.css";

// Responsive layouts do the main work. Fit unusually long content or short
// viewports into the remaining space without clipping controls or adding scroll.
export default function FitViewport({ children }) {
  const frame = useRef(null);
  const content = useRef(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const measure = () => {
      const available = frame.current.clientHeight;
      const height = content.current.offsetHeight;
      setScale(height > 0 ? Math.min(1, available / height) : 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame.current);
    observer.observe(content.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="fit-viewport" ref={frame}>
      <div
        className="fit-content"
        ref={content}
        style={{ "--fit-scale": scale }}
      >
        {children}
      </div>
    </div>
  );
}
