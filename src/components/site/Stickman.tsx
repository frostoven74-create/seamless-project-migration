/**
 * The SDG stickman, extracted so the corner guide and the full guided tour present the same
 * character. Pure SVG and CSS animation: no image asset, no runtime dependency.
 */
const TICKS = Array.from({ length: 17 }, (_, i) => i + 1);

export function Stickman({ className, halo = true }: { className?: string; halo?: boolean }) {
  return (
    <svg viewBox="0 0 84 100" aria-hidden className={className ?? "h-full w-full"}>
      <ellipse cx="42" cy="94" rx="15" ry="2.5" className="text-bone/10" fill="currentColor" />
      <g className="guide-bob">
        {halo &&
          TICKS.map((n) => (
            <line
              key={n}
              x1="42"
              y1="8"
              x2="42"
              y2="13"
              stroke={`var(--sdg-${n})`}
              strokeWidth="2.4"
              strokeLinecap="round"
              transform={`rotate(${((n - 1) * 360) / 17} 42 30)`}
            />
          ))}
        <circle
          cx="42"
          cy="30"
          r="11.5"
          fill="var(--void)"
          stroke="var(--bone)"
          strokeWidth="1.6"
        />
        <g
          className="guide-blink"
          style={{ transformOrigin: "42px 28px", transformBox: "view-box" }}
        >
          <circle cx="38" cy="28" r="1.3" fill="var(--bone)" />
          <circle cx="46" cy="28" r="1.3" fill="var(--bone)" />
        </g>
        <path
          d="M38.5 33.5 Q42 36.5 45.5 33.5"
          fill="none"
          stroke="var(--sprout)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="42"
          y1="41.5"
          x2="42"
          y2="64"
          stroke="var(--bone)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M42 48 L32 56"
          fill="none"
          stroke="var(--bone)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="32" cy="56" r="1.8" fill="var(--sprout)" />
        <g className="guide-arm" style={{ transformOrigin: "42px 47px", transformBox: "view-box" }}>
          <path
            d="M42 47 L53.5 39.5"
            fill="none"
            stroke="var(--bone)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="53.5" cy="39.5" r="1.8" fill="var(--sprout)" />
        </g>
        <path
          d="M42 64 L34 83"
          fill="none"
          stroke="var(--bone)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M42 64 L50 83"
          fill="none"
          stroke="var(--bone)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M34 83 L29.5 83.5"
          fill="none"
          stroke="var(--bone)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M50 83 L54.5 83.5"
          fill="none"
          stroke="var(--bone)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
