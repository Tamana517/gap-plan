import { useEffect, useState } from "react";

const BAND_BG = { high: "bg-pressure-high", mid: "bg-pressure-mid", low: "bg-pressure-low" };
const BAND_TEXT = { high: "text-pressure-high", mid: "text-pressure-mid", low: "text-pressure-low" };

export default function PressureGauge({ score, band, delay = 0 }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setWidth(score), 40 + delay);
    return () => clearTimeout(t);
  }, [score, delay]);

  return (
    <div className="flex items-center gap-3">
      <div className="h-2 w-28 overflow-hidden rounded-full bg-panel-bg">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${BAND_BG[band]}`}
          style={{ width: `${width}%` }}
        />
      </div>
      <span className={`font-mono text-sm font-semibold tabular-nums ${BAND_TEXT[band]}`}>{score}</span>
    </div>
  );
}
