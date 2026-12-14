const STRIPES = [
  { path: "M35.53 10.07L43.52 12.27L19.92 98.08L11.93 95.89Z", from: [34.15, 30.71], to: [21.56, 76.48] },
  { path: "M50.32 14.14L58.31 16.34L34.71 102.15L26.72 99.95Z", from: [51.43, 25.74], to: [33.87, 89.58] },
  { path: "M65.12 18.21L73.11 20.41L49.51 106.22L41.52 104.02Z", from: [67.53, 25.06], to: [47.36, 98.41] },
  { path: "M79.91 22.28L87.9 24.47L64.3 110.29L56.31 108.09Z", from: [82.32, 29.12], to: [62.15, 102.48] },
  { path: "M94.71 26.35L102.69 28.54L79.09 114.36L71.1 112.16Z", from: [96.68, 34.79], to: [77.38, 104.95] },
  { path: "M109.5 30.41L117.49 32.61L93.89 118.43L85.9 116.23Z", from: [111.44, 38.97], to: [92.21, 108.91] },
];

const COLORS = [
  { offset: 0, color: "#A9C7FF", wide: "color(display-p3 0.6627 0.7804 1)" },
  { offset: 0.5, color: "#3A72F0", wide: "color(display-p3 0.2275 0.4471 0.9412)" },
  { offset: 0.75, color: "#4FC38A", wide: "color(display-p3 0.3098 0.7647 0.5412)" },
  { offset: 0.875, color: "#F2C46D", wide: "color(display-p3 0.949 0.7686 0.4275)" },
  { offset: 1, color: "#F0717D", wide: "color(display-p3 0.9412 0.4431 0.4902)" },
];

/** The symbol's shapes, drawn once per page. `Logo` points to them. */
export function LogoSprite() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <linearGradient id="logo-colors">
          {COLORS.map(({ offset, color, wide }) => (
            <stop key={offset} offset={offset} stopColor={color} style={{ stopColor: wide }} />
          ))}
        </linearGradient>
        {STRIPES.map(({ from, to }, i) => (
          <linearGradient
            key={i}
            id={`logo-stripe-${i}`}
            href="#logo-colors"
            gradientUnits="userSpaceOnUse"
            x1={from[0]}
            y1={from[1]}
            x2={to[0]}
            y2={to[1]}
          />
        ))}
        <clipPath id="logo-circle">
          <circle cx="64.71" cy="64.25" r="42.5" />
        </clipPath>
        {/* six stripes: the full symbol has eleven, too many to read at this size */}
        <symbol id="logo-mark" viewBox="22.2 21.7 85 85">
          <g clipPath="url(#logo-circle)">
            {STRIPES.map(({ path }, i) => (
              <path key={i} fill={`url(#logo-stripe-${i})`} d={path} />
            ))}
          </g>
        </symbol>
      </defs>
    </svg>
  );
}

export function Logo() {
  return (
    <a className="logo" href="#top">
      <svg width="27" height="27" aria-hidden="true">
        <use href="#logo-mark" />
      </svg>
      Replay Trader
    </a>
  );
}
