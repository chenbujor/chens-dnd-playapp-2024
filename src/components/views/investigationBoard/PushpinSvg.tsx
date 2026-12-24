interface PushpinSvgProps {
  tackColor: string;
}

export const PushpinSvg = ({ tackColor }: PushpinSvgProps) => (
  <svg viewBox="0 0 28 28" className="h-full w-full block overflow-visible">
    {/* Soft cast shadow on the board */}
    <ellipse
      cx="16.5"
      cy="15.8"
      rx="4.2"
      ry="1.8"
      transform="rotate(-18 16.5 15.8)"
      fill="#2a1f16"
      opacity="0.28"
    />

    {/* Pinhole & metallic needle entering exact center (14,14) */}
    <circle cx="14" cy="14" r="1.4" fill="#2a1f16" opacity="0.65" />
    <line x1="14" y1="14" x2="18.2" y2="8.8" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
    <line x1="14" y1="14" x2="18.2" y2="8.8" stroke="#475569" strokeWidth="0.7" strokeLinecap="round" />

    {/* Angled 3D pushpin collar, barrel & domed head */}
    <g transform="translate(19.6, 7.2) rotate(38)">
      {/* Lower flange */}
      <ellipse cx="0" cy="2.1" rx="4.8" ry="2" fill={tackColor} stroke="#f7f1e3" strokeWidth="0.8" />
      {/* Narrow waist / grip */}
      <rect x="-2.4" y="-2.4" width="4.8" height="4.4" rx="1.1" fill={tackColor} />
      {/* Top domed head */}
      <ellipse cx="0" cy="-2.6" rx="5.5" ry="2.5" fill={tackColor} stroke="#f7f1e3" strokeWidth="0.95" />
      {/* Specular highlight */}
      <ellipse cx="-1.5" cy="-3.2" rx="1.9" ry="0.8" fill="#ffffff" opacity="0.58" />
    </g>
  </svg>
);
