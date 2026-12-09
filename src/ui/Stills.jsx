// One still frame per scale level, drawn in SVG. Used for reduced motion and when WebGL is
// unavailable. Decorative: the beat text carries the meaning.
const S = { line: '#4b7a70', dim: '#1f3a34', ink: '#e4eeea', sig: '#b6ff3b', amber: '#ffb347', flag: '#ff6f5e', panel: '#0d1714' };

function Frame({ children, label }) {
  return (
    <svg className="still" viewBox="0 0 480 300" role="img" aria-label={label}>
      <rect width="480" height="300" fill="#081110" />
      <g stroke={S.dim} strokeWidth="0.6">
        {Array.from({ length: 13 }).map((_, i) => (
          <line key={'v' + i} x1={i * 40} y1="0" x2={i * 40} y2="300" />
        ))}
        {Array.from({ length: 8 }).map((_, i) => (
          <line key={'h' + i} x1="0" y1={i * 40} x2="480" y2={i * 40} />
        ))}
      </g>
      {children}
    </svg>
  );
}

const stills = {
  lab: (
    <Frame label="The lab from above: benches, instruments, a server rack and a door">
      <g fill="none" stroke={S.line} strokeWidth="2">
        <rect x="40" y="40" width="400" height="220" />
        <rect x="190" y="130" width="100" height="36" stroke={S.sig} />
        <rect x="90" y="52" width="200" height="30" />
        <rect x="60" y="190" width="70" height="32" />
        <rect x="400" y="140" width="28" height="44" />
      </g>
      <rect x="340" y="34" width="44" height="12" fill={S.amber} />
    </Frame>
  ),
  bench: (
    <Frame label="A liquid handler over a 96-well plate">
      <rect x="60" y="210" width="360" height="20" fill={S.panel} stroke={S.line} />
      <rect x="60" y="60" width="360" height="12" fill={S.line} />
      <rect x="150" y="72" width="40" height="40" fill={S.ink} />
      {Array.from({ length: 8 }).map((_, i) => (
        <line key={i} x1={154 + i * 4.5} y1="112" x2={154 + i * 4.5} y2="168" stroke={S.ink} />
      ))}
      {Array.from({ length: 96 }).map((_, i) => (
        <circle key={i} cx={110 + (i % 12) * 11} cy={180 + Math.floor(i / 12) * 3.5} r="2.4" fill={i % 12 < 7 ? S.sig : S.dim} />
      ))}
    </Frame>
  ),
  vial: (
    <Frame label="An autosampler needle through the septum of a capped sample vial in a tray; extracted values beside it, two flagged for review">
      {/* tray */}
      <rect x="40" y="236" width="300" height="34" fill="none" stroke={S.line} strokeWidth="2" />
      {/* needle holder, spring, puncture foot, needle */}
      <rect x="112" y="20" width="40" height="30" fill="none" stroke={S.ink} strokeWidth="2" />
      <path d="M124 50 l16 6 l-16 6 l16 6 l-16 6 l16 6 l-16 6" fill="none" stroke={S.line} strokeWidth="1.5" />
      <rect x="110" y="92" width="44" height="10" fill={S.line} />
      <line x1="132" y1="50" x2="132" y2="214" stroke={S.ink} strokeWidth="1.5" />
      {/* cap, vial, liquid with meniscus */}
      <rect x="108" y="102" width="48" height="20" fill="none" stroke={S.ink} strokeWidth="2" />
      <path d="M114 122 v8 q-4 6 -4 12 v96 h44 v-96 q0 -6 -4 -12 v-8" fill="none" stroke={S.ink} strokeWidth="2" />
      <path d="M112 178 q20 6 40 0 v58 h-40 z" fill={S.sig} opacity="0.35" />
      {Array.from({ length: 8 }).map((_, i) => (
        <rect key={i} x="250" y={40 + i * 24} width="120" height="16" fill="none" stroke={[2, 6].includes(i) ? S.flag : S.ink} strokeWidth="1.5" opacity={[2, 6].includes(i) ? 1 : 0.7} transform={[2, 6].includes(i) ? 'translate(10 0)' : undefined} />
      ))}
    </Frame>
  ),
  ms: (
    <Frame label="Inside the mass spec: a column with analytes separating into coloured bands">
      <rect x="40" y="110" width="400" height="80" fill="none" stroke={S.line} strokeWidth="2" />
      {[S.sig, '#3fe0c5', S.amber, '#ff5aa8', '#9d8cff'].map((c, i) => (
        <rect key={i} x={80 + i * 74} y="112" width={14 + i * 4} height="76" fill={c} opacity="0.55" />
      ))}
      {Array.from({ length: 60 }).map((_, i) => (
        <circle key={i} cx={(i * 37) % 440 + 20} cy={60 + ((i * 53) % 180)} r="1.6" fill={S.sig} opacity="0.6" />
      ))}
    </Frame>
  ),
  molecule: (
    <Frame label="A small molecule beside its graph view">
      <g stroke="#9fb4ad" strokeWidth="3">
        <polygon points="90,110 120,93 150,110 150,145 120,162 90,145" fill="none" />
        <line x1="150" y1="110" x2="180" y2="128" />
      </g>
      {[[90, 110], [120, 93], [150, 110], [150, 145], [120, 162], [90, 145], [180, 128]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="8" fill={i === 6 ? S.sig : S.ink} />
      ))}
      <g stroke={S.sig} strokeWidth="0.8" opacity="0.6">
        {[0, 1, 2, 3].flatMap((a) => [0, 1, 2, 3, 4].map((b) => <line key={a + '-' + b} x1="280" y1={90 + a * 36} x2="360" y2={80 + b * 30} />))}
        {[0, 1, 2, 3, 4].flatMap((a) => [0, 1, 2, 3].map((b) => <line key={'b' + a + b} x1="360" y1={80 + a * 30} x2="430" y2={90 + b * 36} />))}
      </g>
      {[0, 1, 2, 3].map((a) => <circle key={'l' + a} cx="280" cy={90 + a * 36} r="6" fill={S.ink} />)}
      {[0, 1, 2, 3, 4].map((a) => <circle key={'m' + a} cx="360" cy={80 + a * 30} r="6" fill={S.sig} />)}
      {[0, 1, 2, 3].map((a) => <circle key={'r' + a} cx="430" cy={90 + a * 36} r="6" fill={S.ink} />)}
    </Frame>
  ),
  data: (
    <Frame label="Streams of ones and zeros spiralling into one point">
      <defs>
        <radialGradient id="still-core">
          <stop offset="0" stopColor={S.sig} stopOpacity="0.55" />
          <stop offset="1" stopColor={S.sig} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="300" cy="150" r="70" fill="url(#still-core)" />
      <g fontFamily="'IBM Plex Mono', monospace" fill={S.sig} textAnchor="middle" dominantBaseline="middle">
        {Array.from({ length: 9 }).flatMap((_, s) =>
          Array.from({ length: 9 }).map((_, k) => {
            // byte-strings on a flattened spiral, heads (k = 0) nearest the core
            const u = 0.18 + k * 0.09;
            const a = s * 0.7 + u * 2.6;
            const r = 22 + u * 190;
            return (
              <text key={s + '-' + k} x={300 + Math.cos(a) * r} y={150 + Math.sin(a) * r * 0.42} fontSize={9 + u * 7} opacity={1 - k * 0.09}>
                {(s * 7 + k * 3) % 5 < 2 ? '0' : '1'}
              </text>
            );
          })
        )}
      </g>
      <circle cx="300" cy="150" r="5" fill="#efffd6" />
    </Frame>
  ),
  system: (
    <Frame label="The LIMS as a schematic linking every instrument to one server">
      {[[80, 80, 'Intake'], [80, 220, 'Liquid handler'], [240, 60, 'QTOF'], [240, 240, 'LC-MS/MS']].map(([x, y]) => (
        <path key={x + '-' + y} d={`M${x + 50} ${y} Q 330 ${(y + 150) / 2} 390 150`} fill="none" stroke={S.sig} strokeWidth="2" />
      ))}
      {[[80, 80], [80, 220], [240, 60], [240, 240]].map(([x, y]) => (
        <rect key={x + '' + y} x={x - 10} y={y - 14} width="60" height="28" fill={S.panel} stroke={S.line} />
      ))}
      <rect x="390" y="120" width="40" height="60" fill={S.panel} stroke={S.sig} strokeWidth="2" />
    </Frame>
  ),
  door: (
    <Frame label="An open door with warm light outside">
      <rect x="200" y="50" width="90" height="220" fill={S.amber} opacity="0.85" />
      <polygon points="200,50 150,70 150,262 200,270" fill={S.panel} stroke={S.line} />
      <polygon points="200,270 290,270 380,300 110,300" fill={S.amber} opacity="0.25" />
    </Frame>
  ),
};

export default function Still({ step }) {
  return stills[step] || null;
}
