import { useId, type SVGProps } from "react";

export interface MoviesClubIconProps extends Omit<SVGProps<SVGSVGElement>, "width" | "height"> {
  /** Rendered width and height. Defaults to 512px. */
  size?: number | string;
  /** Accessible title for the SVG logo. */
  title?: string;
  /** Hide the small tagline for compact placements. */
  showTagline?: boolean;
}

/**
 * The Movies Club — black and gold cinematic logo.
 * Self-contained SVG: no image assets, icon packages, or external fonts required.
 */
export default function MoviesClubIcon({
  size = 512,
  showTagline = true,
  className,
  title = "The Movies Club",
  ...svgProps
}: MoviesClubIconProps) {
  // Unique SVG IDs allow multiple logo instances on the same page.
  const instanceId = useId().replace(/:/g, "");
  const titleId = `${instanceId}-title`;
  const goldId = `${instanceId}-gold`;
  const goldDarkId = `${instanceId}-gold-dark`;
  const silverId = `${instanceId}-silver`;
  const panelId = `${instanceId}-panel`;
  const glowId = `${instanceId}-glow`;
  const softGlowId = `${instanceId}-soft-glow`;
  const shadowId = `${instanceId}-shadow`;

  return (
    <svg
      aria-labelledby={titleId}
      className={className}
      height={size}
      role="img"
      viewBox="0 0 512 512"
      width={size}
      xmlns="http://www.w3.org/2000/svg"
      {...svgProps}
    >
      <title id={titleId}>{title}</title>
      <defs>
        <linearGradient id={goldId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF2A6" />
          <stop offset="0.28" stopColor="#FFD84D" />
          <stop offset="0.62" stopColor="#EBA900" />
          <stop offset="1" stopColor="#FFF0A0" />
        </linearGradient>
        <linearGradient id={goldDarkId} x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#FFE987" />
          <stop offset="0.5" stopColor="#E8A600" />
          <stop offset="1" stopColor="#9E5D00" />
        </linearGradient>
        <linearGradient id={silverId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.55" stopColor="#D7D9DE" />
          <stop offset="1" stopColor="#858992" />
        </linearGradient>
        <linearGradient id={panelId} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#242424" />
          <stop offset="0.5" stopColor="#090909" />
          <stop offset="1" stopColor="#17130A" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="42%" r="65%">
          <stop offset="0" stopColor="#45300A" stopOpacity="0.62" />
          <stop offset="0.68" stopColor="#120D03" stopOpacity="0.24" />
          <stop offset="1" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <filter id={softGlowId} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={shadowId} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.9" />
        </filter>
      </defs>

      {/* Dark app tile and illuminated circular frame */}
      <rect x="8" y="8" width="496" height="496" rx="74" fill="#050505" />
      <rect x="17" y="17" width="478" height="478" rx="68" fill={`url(#${panelId})`} />
      <circle cx="256" cy="252" r="218" fill={`url(#${glowId})`} />
      <circle cx="256" cy="256" r="224" fill="none" stroke="#6D4300" strokeWidth="9" opacity="0.7" />
      <circle cx="256" cy="256" r="222" fill="none" stroke={`url(#${goldId})`} strokeWidth="4.5" filter={`url(#${softGlowId})`} />

      {/* Backdrop film strip */}
      <path
        d="M54 213 C101 165 145 177 188 211 C225 241 259 239 303 205 C350 168 397 169 456 207"
        fill="none"
        stroke="#9C6A0D"
        strokeWidth="34"
        opacity="0.65"
      />
      <path
        d="M54 213 C101 165 145 177 188 211 C225 241 259 239 303 205 C350 168 397 169 456 207"
        fill="none"
        stroke={`url(#${goldDarkId})`}
        strokeWidth="2"
        strokeDasharray="8 9"
        opacity="0.9"
      />

      {/* Clapperboard */}
      <g transform="translate(114 73) rotate(-13 107 75)" filter={`url(#${shadowId})`}>
        <rect x="7" y="35" width="204" height="124" rx="12" fill="#080808" stroke={`url(#${goldId})`} strokeWidth="3" />
        <path d="M10 42 L207 42 L207 75 L10 75 Z" fill="#171717" stroke="#D8A21D" strokeWidth="2" />
        <path d="M22 42 L49 42 L65 75 L38 75 Z M82 42 L109 42 L125 75 L98 75 Z M142 42 L169 42 L185 75 L158 75 Z" fill="#F1F1F1" />
        <path d="M10 84 H207 M10 116 H207" stroke="#A8A8A8" strokeWidth="2" opacity="0.8" />
        <circle cx="25" cy="143" r="4" fill="#E8AD22" />
        <circle cx="193" cy="143" r="4" fill="#E8AD22" />
      </g>

      {/* Crown */}
      <g filter={`url(#${shadowId})`}>
        <path d="M208 110 L195 65 L225 86 L256 48 L287 86 L317 65 L304 110 Z" fill={`url(#${goldId})`} stroke="#FFD95D" strokeWidth="3" strokeLinejoin="round" />
        <path d="M207 110 H305 L299 126 H213 Z" fill={`url(#${goldDarkId})`} stroke="#F9D35B" strokeWidth="2" />
        <circle cx="195" cy="64" r="6" fill="#FFF0A0" />
        <circle cx="256" cy="47" r="7" fill="#FFF0A0" />
        <circle cx="317" cy="64" r="6" fill="#FFF0A0" />
      </g>

      {/* Film reel */}
      <g transform="translate(256 174)" filter={`url(#${shadowId})`}>
        <circle r="83" fill="#090909" stroke="#B77B08" strokeWidth="9" />
        <circle r="76" fill={`url(#${goldId})`} stroke="#FFE17A" strokeWidth="2.5" />
        <circle r="65" fill="#0A0A0A" stroke="#D08E0C" strokeWidth="3" />
        <g fill={`url(#${goldDarkId})`} stroke="#FBE18B" strokeWidth="2">
          <circle cx="0" cy="-39" r="20" />
          <circle cx="37" cy="-12" r="20" />
          <circle cx="23" cy="32" r="20" />
          <circle cx="-23" cy="32" r="20" />
          <circle cx="-37" cy="-12" r="20" />
        </g>
        <circle r="9" fill="#080808" stroke="#F6CF54" strokeWidth="2" />
      </g>

      {/* Small play button overlapping the reel */}
      <g transform="translate(156 196)" filter={`url(#${shadowId})`}>
        <path d="M0 20 Q0 0 22 7 L104 48 Q124 58 104 71 L22 112 Q0 120 0 98 Z" fill="#070707" stroke={`url(#${goldId})`} strokeWidth="7" />
        <path d="M41 38 Q34 34 34 45 V81 Q34 92 45 86 L83 66 Q95 60 83 54 Z" fill={`url(#${goldId})`} />
      </g>

      {/* Main wordmark */}
      <g textAnchor="middle" filter={`url(#${shadowId})`}>
        <text x="256" y="297" fill={`url(#${silverId})`} fontFamily="Arial Black, Impact, sans-serif" fontSize="27" fontWeight="900" letterSpacing="9">THE</text>
        <path d="M115 305 H184 M328 305 H397" stroke={`url(#${goldId})`} strokeWidth="3" />
        <text x="256" y="365" fill={`url(#${silverId})`} stroke="#A46A07" strokeWidth="1.5" paintOrder="stroke" fontFamily="Arial Black, Impact, sans-serif" fontSize="62" fontWeight="900" letterSpacing="-3">MOVIES</text>
        {/* Gold reel replaces the O for a distinctive brand mark. */}
        <circle cx="186" cy="344" r="19" fill={`url(#${goldId})`} stroke="#FFF0A0" strokeWidth="2" />
        <circle cx="186" cy="344" r="14" fill="#101010" stroke="#9B690C" strokeWidth="1.5" />
        <g fill={`url(#${goldId})`}>
          <circle cx="186" cy="336" r="4.5" />
          <circle cx="194" cy="344" r="4.5" />
          <circle cx="186" cy="352" r="4.5" />
          <circle cx="178" cy="344" r="4.5" />
        </g>
        <text x="256" y="416" fill={`url(#${goldId})`} fontFamily="Brush Script MT, Segoe Script, cursive" fontSize="65" fontWeight="700" fontStyle="italic" letterSpacing="1">CLUB</text>
        <path d="M148 428 Q256 449 364 428" fill="none" stroke={`url(#${goldId})`} strokeWidth="3" />
      </g>

      {/* Stars and accent lines */}
      <g fill={`url(#${goldId})`}>
        <path d="M104 389 L109 402 L123 402 L112 410 L116 424 L104 415 L92 424 L96 410 L85 402 L99 402 Z" />
        <path d="M408 389 L413 402 L427 402 L416 410 L420 424 L408 415 L396 424 L400 410 L389 402 L403 402 Z" />
      </g>
      <path d="M128 407 H161 M351 407 H384" stroke="#D99B12" strokeWidth="2" />

      {showTagline && (
        <text
          x="256"
          y="463"
          fill="#F2E7C2"
          fontFamily="Arial, sans-serif"
          fontSize="11"
          fontWeight="700"
          letterSpacing="3.3"
          textAnchor="middle"
        >
          WATCH  •  DISCOVER  •  ENJOY
        </text>
      )}
    </svg>
  );
}
