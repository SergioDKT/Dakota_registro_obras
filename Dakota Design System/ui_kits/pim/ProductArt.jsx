/* eslint-disable */
// Reusable product art — minimal technical SVG renderings.

const ProductImage = ({ kind, size = 110 }) => {
  if (kind === 'plot-2mm' || kind === 'plot-4mm') {
    const tabW = kind === 'plot-2mm' ? 3.5 : 7;
    const tabOff = (200 - tabW) / 2;
    return (
      <svg viewBox="0 0 200 200" fill="none" width={size} height={size}>
        <circle cx="100" cy="100" r="80" stroke="#111" strokeWidth="1.5"/>
        <circle cx="100" cy="100" r="60" stroke="#111" strokeWidth="1.5"/>
        <circle cx="100" cy="100" r="6" fill="#111"/>
        <rect x={tabOff} y="14" width={tabW} height="14" fill="#111"/>
        <rect x={tabOff} y="172" width={tabW} height="14" fill="#111"/>
        <rect x="14" y={tabOff} width="14" height={tabW} fill="#111"/>
        <rect x="172" y={tabOff} width="14" height={tabW} fill="#111"/>
      </svg>
    );
  }
  if (kind === 'ext') {
    return (
      <svg viewBox="0 0 200 200" fill="none" width={size} height={size}>
        <rect x="55" y="80" width="90" height="40" stroke="#111" strokeWidth="1.5"/>
        <line x1="55" y1="90" x2="145" y2="90" stroke="#111" strokeWidth="0.8"/>
        <line x1="55" y1="100" x2="145" y2="100" stroke="#111" strokeWidth="0.8"/>
        <line x1="55" y1="110" x2="145" y2="110" stroke="#111" strokeWidth="0.8"/>
      </svg>
    );
  }
  if (kind === 'self') {
    return (
      <svg viewBox="0 0 200 200" fill="none" width={size} height={size}>
        <ellipse cx="100" cy="115" rx="80" ry="14" stroke="#111" strokeWidth="1.5"/>
        <ellipse cx="100" cy="100" rx="60" ry="10" stroke="#111" strokeWidth="1.5"/>
        <circle cx="100" cy="100" r="6" fill="#111"/>
        <line x1="20" y1="115" x2="20" y2="130" stroke="#111" strokeWidth="1.5"/>
        <line x1="180" y1="115" x2="180" y2="130" stroke="#111" strokeWidth="1.5"/>
      </svg>
    );
  }
  if (kind === 'gasket') {
    return (
      <svg viewBox="0 0 200 200" fill="none" width={size} height={size}>
        <circle cx="100" cy="100" r="75" stroke="#111" strokeWidth="1.5"/>
        <circle cx="100" cy="100" r="55" stroke="#111" strokeWidth="1.5"/>
        <g stroke="#111" strokeWidth="0.8" strokeDasharray="3 3">
          <circle cx="100" cy="100" r="65"/>
        </g>
      </svg>
    );
  }
  return null;
};

const ProductSide = ({ size = 220 }) => (
  <svg viewBox="0 0 200 200" fill="none" width={size} height={size}>
    <rect x="40" y="50" width="120" height="14" stroke="#111" strokeWidth="1.5"/>
    <rect x="78" y="64" width="44" height="60" stroke="#111" strokeWidth="1.5"/>
    <line x1="78" y1="74" x2="122" y2="74" stroke="#111" strokeWidth="0.9"/>
    <line x1="78" y1="84" x2="122" y2="84" stroke="#111" strokeWidth="0.9"/>
    <line x1="78" y1="94" x2="122" y2="94" stroke="#111" strokeWidth="0.9"/>
    <line x1="78" y1="104" x2="122" y2="104" stroke="#111" strokeWidth="0.9"/>
    <line x1="78" y1="114" x2="122" y2="114" stroke="#111" strokeWidth="0.9"/>
    <path d="M 30 124 L 170 124 L 158 150 L 42 150 Z" stroke="#111" strokeWidth="1.5"/>
    <line x1="60" y1="136" x2="80" y2="136" stroke="#111" strokeWidth="1.2"/>
    <line x1="90" y1="136" x2="110" y2="136" stroke="#111" strokeWidth="1.2"/>
    <line x1="120" y1="136" x2="140" y2="136" stroke="#111" strokeWidth="1.2"/>
    {/* measure ticks */}
    <g stroke="#8899A6" strokeWidth="0.7">
      <line x1="180" y1="50" x2="190" y2="50"/>
      <line x1="180" y1="150" x2="190" y2="150"/>
      <line x1="185" y1="50" x2="185" y2="150"/>
      <text x="190" y="100" fontFamily="Geist Mono" fontSize="9" fill="#8899A6" stroke="none">36 mm</text>
    </g>
  </svg>
);

const InstallStep = ({ n }) => (
  <svg viewBox="0 0 200 120" fill="none" width="100%" height="100%">
    {n === 1 && (
      <g>
        {/* clean base surface */}
        <line x1="20" y1="90" x2="180" y2="90" stroke="#111" strokeWidth="1.5"/>
        <line x1="20" y1="90" x2="25" y2="98" stroke="#8899A6" strokeWidth="0.8"/>
        <line x1="40" y1="90" x2="45" y2="98" stroke="#8899A6" strokeWidth="0.8"/>
        <line x1="60" y1="90" x2="65" y2="98" stroke="#8899A6" strokeWidth="0.8"/>
        <line x1="80" y1="90" x2="85" y2="98" stroke="#8899A6" strokeWidth="0.8"/>
        <line x1="100" y1="90" x2="105" y2="98" stroke="#8899A6" strokeWidth="0.8"/>
        <line x1="120" y1="90" x2="125" y2="98" stroke="#8899A6" strokeWidth="0.8"/>
        <line x1="140" y1="90" x2="145" y2="98" stroke="#8899A6" strokeWidth="0.8"/>
        <line x1="160" y1="90" x2="165" y2="98" stroke="#8899A6" strokeWidth="0.8"/>
      </g>
    )}
    {n === 2 && (
      <g>
        {/* plot on base */}
        <line x1="20" y1="90" x2="180" y2="90" stroke="#111" strokeWidth="1.5"/>
        <rect x="80" y="40" width="40" height="6" stroke="#111" strokeWidth="1.5"/>
        <rect x="90" y="46" width="20" height="36" stroke="#111" strokeWidth="1.5"/>
        <path d="M 70 82 L 130 82 L 124 90 L 76 90 Z" stroke="#111" strokeWidth="1.5"/>
        {/* arrow showing placement */}
        <line x1="100" y1="20" x2="100" y2="35" stroke="#005496" strokeWidth="1.2"/>
        <polyline points="96 31 100 36 104 31" stroke="#005496" strokeWidth="1.2" fill="none"/>
      </g>
    )}
    {n === 3 && (
      <g>
        {/* plot with tile on top */}
        <line x1="20" y1="98" x2="180" y2="98" stroke="#111" strokeWidth="1.5"/>
        <rect x="40" y="30" width="55" height="8" stroke="#111" strokeWidth="1.5"/>
        <rect x="105" y="30" width="55" height="8" stroke="#111" strokeWidth="1.5"/>
        <rect x="80" y="40" width="40" height="6" stroke="#111" strokeWidth="1.5"/>
        <rect x="90" y="46" width="20" height="44" stroke="#111" strokeWidth="1.5"/>
        <path d="M 70 90 L 130 90 L 124 98 L 76 98 Z" stroke="#111" strokeWidth="1.5"/>
      </g>
    )}
  </svg>
);

window.ProductImage = ProductImage;
window.ProductSide = ProductSide;
window.InstallStep = InstallStep;
