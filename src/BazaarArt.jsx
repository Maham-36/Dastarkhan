import React from "react";

// A shared painted motif, repeated on the serving bowl and shop signs.
export function Blossom({
  x = 0,
  y = 0,
  size = 1,
  ink = "currentColor",
  center = "#ffda65",
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <path
          key={a}
          transform={`rotate(${a})`}
          fill={ink}
          d="M0 -1Q-5 -6 0 -10Q5 -6 0 -1"
        />
      ))}
      <circle r="2.8" fill={center} />
    </g>
  );
}

export function Bowl() {
  return (
    <svg className="bowl" viewBox="0 0 62 54" fill="none" aria-hidden="true">
      <path
        stroke="currentColor"
        strokeWidth="3.1"
        strokeLinecap="round"
        d="M19 18C24 12 14 10 20 6M30 16C37 9 24 8 32 2M42 18C47 12 38 11 44 6"
      />
      <path
        fill="currentColor"
        d="M3 23H59C57 39 45 48 31 48S6 39 3 23M19 46h24l3 5H16z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="5"
        d="M3 22H59"
      />
      <path stroke="var(--paper)" strokeWidth="2" d="M6 26H56" />
      <Blossom
        x="31"
        y="36"
        size=".8"
        ink="var(--paper)"
        center="currentColor"
      />
      <path
        d="M22 36q-8 1-10-6 6 0 10 6M40 36q8 1 10-6-6 0-10 6"
        fill="var(--paper)"
      />
    </svg>
  );
}

export function Steam() {
  return (
    <svg
      className="steam"
      viewBox="0 0 90 52"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
    >
      <path d="M18 46Q26 36 15 27Q8 21 14 13" />
      <path d="M45 40Q54 30 42 19Q35 10 43 3" />
      <path d="M72 47Q81 37 70 29Q61 22 68 14" />
    </svg>
  );
}

const silhouettes = [
  "M3 22Q16 22 20 10H56Q78 -5 100 10H136Q140 22 153 22V67Q142 67 139 78H17Q14 67 3 67Z",
  "M4 13H21Q28 13 33 5H123Q128 13 135 13H152V71H135Q128 71 123 79H33Q28 71 21 71H4Z",
  "M4 24Q16 24 20 16Q78 -6 136 16Q140 24 152 24V62Q141 62 136 75H20Q15 62 4 62Z",
  "M15 8H141L153 20V66L141 78H15L3 66V20Z",
  "M5 17Q18 17 18 8H53Q78 -2 103 8H138Q138 17 151 17V68Q138 68 138 77H18Q18 68 5 68Z",
];
export function ShopSign({ name, index }) {
  const shape = silhouettes[index % 5];
  const parts = name.trim().split(/\s+/);
  const first =
    parts.length > 1
      ? parts.splice(0, Math.floor(parts.length / 2)).join(" ")
      : parts.shift();
  return (
    <span className="signPlate">
      <svg viewBox="0 0 156 86" fill="none" aria-hidden="true">
        <path
          d={shape}
          fill="var(--paint)"
          stroke="var(--paint)"
          strokeWidth="3"
        />
        <path
          d={shape}
          transform="translate(4.68 3.44) scale(.94 .92)"
          stroke="var(--trim)"
          strokeWidth="1.5"
        />
        <path
          d={shape}
          transform="translate(8.58 6.02) scale(.89 .86)"
          stroke="var(--trim)"
          strokeWidth="1.4"
          strokeDasharray="1.5 2.5"
        />
        {[19, 137].map((x) => (
          <g key={x}>
            <Blossom
              x={x}
              y="43"
              size=".64"
              ink="var(--trim)"
              center="var(--paint)"
            />
            <path
              d={`M${x} 35l-2.4 -3 2.4 -3 2.4 3z M${x} 51l-2.4 3 2.4 3 2.4 -3z`}
              fill="var(--trim)"
            />
          </g>
        ))}
        <path d="M58 67h14l6 -3 6 3h14l-14 1-6 2-6-2Z" fill="var(--trim)" />
      </svg>
      <span className={"signLetters" + (first.length > 9 ? " tight" : "")}>
        <span>{first}</span>
        {parts.length > 0 && <span>{parts.join(" ")}</span>}
      </span>
    </span>
  );
}

// Each level represents one tenth of the goal, including partial pledges.
export function RotiStack({ value, total }) {
  const fill = (10 * value) / total;
  return (
    <svg
      className="rotiStack"
      viewBox="0 0 140 92"
      role="img"
      aria-label={value + " of " + total + " pledged"}
    >
      <path
        d="M3 69Q70 50 137 69C128 99 14 99 3 69"
        fill="#00665d"
        stroke="#481333"
        strokeWidth="1.8"
      />
      <ellipse
        cx="70"
        cy="68"
        rx="67"
        ry="15"
        fill="#fff9eb"
        stroke="#481333"
        strokeWidth="2"
      />
      <path
        d="M21 80q49 17 98 0"
        fill="none"
        stroke="#ffcd3f"
        strokeWidth="3"
        strokeDasharray="3 4"
      />
      {Array.from({ length: 10 }, (_, i) => {
        const y = 65 - i * 5.5,
          filled = i < fill;
        return (
          <g transform={`translate(${[0, 2, -1, 3, -3][i % 5]} ${y})`} key={i}>
            <path
              d="M18 1C11 -12 43 -11 66 -12S129 -11 122 1Q121 11 82 11Q20 13 18 1Z"
              fill={filled ? "#efa544" : "none"}
              stroke={filled ? "#58290e" : "#bb6182"}
              strokeWidth={filled ? "1.6" : "1.1"}
              strokeDasharray={filled ? "none" : "3 4"}
              opacity={filled ? 1 : 0.76}
            />
            {filled && (
              <>
                <ellipse
                  cx="70"
                  cy="-2.5"
                  rx="52"
                  ry="9.6"
                  fill="#ffda84"
                  stroke="#743719"
                  strokeWidth="1.25"
                />
                <path
                  d="M31 0l5-2m9 3 2 1m6-7 6 1m6 5 3 1m10-7 4-1m0 7 5-2m6-3 2 1m9 2 3 1M67-6h1"
                  stroke="#af5823"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
