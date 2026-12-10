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
  // John's desk (the contact beat): pinboard with clippings, a printout, a map and a card; three
  // framed diplomas; the monitor; books, award, medal, molecule, a framed photo and the résumé.
  contact: (
    <Frame label="John's desk at night: a pinboard of press clippings, three framed diplomas, a monitor, books, an award, a medal, a molecule model, a magazine and a framed photo">
      <rect x="150" y="16" width="330" height="40" fill={S.panel} />
      <rect x="150" y="56" width="330" height="3" fill="#fff1d6" opacity="0.8" />
      {/* pinboard */}
      <rect x="168" y="68" width="190" height="112" fill="#7a5a3a" stroke="#a07a4c" strokeWidth="5" />
      {[[178, 78], [212, 78], [246, 78]].map(([x, y]) => (
        <g key={x}>
          <rect x={x} y={y} width="30" height="40" fill="#ece6d6" />
          <rect x={x + 3} y={y + 3} width="24" height="13" fill="#a59d8b" />
          <circle cx={x + 15} cy={y + 2} r="2" fill="#c92a26" />
        </g>
      ))}
      <rect x="282" y="78" width="34" height="27" fill="#ece6d6" />
      <path d="M287 92 l6 -6 l10 2 l8 -3 l3 5 l-6 6 l-12 1 z" fill="#cfdde6" stroke="#3c5a7a" />
      <rect x="284" y="112" width="31" height="34" fill="#eceeea" />
      <rect x="178" y="130" width="54" height="22" fill="#efece3" />
      <path d="M182 148 q6 -2 9 -10 q3 10 7 -1 q4 13 9 3 q4 8 21 8" fill="none" stroke="#2348a6" strokeWidth="1.2" />
      {/* diplomas */}
      {[68, 112, 156].map((y) => (
        <rect key={y} x="378" y={y} width="48" height="38" fill="#efe7d3" stroke="#4f1112" strokeWidth="4" />
      ))}
      {/* monitor and keyboard */}
      <rect x="222" y="152" width="112" height="66" fill="#0a110f" stroke="#1b282b" strokeWidth="4" />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={230 + i * 33} y="168" width="28" height="36" fill="none" stroke={i < 2 ? S.sig : S.line} strokeWidth="1.5" />
      ))}
      <rect x="274" y="218" width="8" height="16" fill="#1b282b" />
      <rect x="0" y="234" width="480" height="66" fill="#0e1113" />
      <rect x="250" y="246" width="70" height="10" fill="#1b282b" />
      <rect x="250" y="246" width="70" height="10" fill={S.sig} opacity="0.12" />
      {/* books, award, medal, molecule */}
      <rect x="340" y="222" width="44" height="12" fill="#c48f2c" />
      <rect x="344" y="212" width="38" height="10" fill="#a3262a" />
      <rect x="390" y="196" width="16" height="32" fill="#cfeff2" opacity="0.5" stroke="#d6fbff" />
      <rect x="388" y="228" width="20" height="6" fill="#0e0d0c" />
      <path d="M414 232 v-34 h16 v34" fill="none" stroke="#4a3221" strokeWidth="2" />
      <rect x="419" y="200" width="6" height="12" fill="#efeee8" />
      <circle cx="422" cy="217" r="3" fill="#d0d4d7" />
      <polygon points="446,196 453,200 453,208 446,212 439,208 439,200" fill="none" stroke="#c6cacb" strokeWidth="1.5" />
      <circle cx="434" cy="198" r="3" fill="#2c52d0" />
      <circle cx="459" cy="211" r="3" fill="#d0281f" />
      <line x1="446" y1="212" x2="446" y2="232" stroke="#b9bec0" />
      {/* the Westmont Magazine, photo and résumé */}
      <polygon points="342,240 374,236 380,262 348,266" fill="#6e1a2a" />
      <rect x="352" y="244" width="12" height="3" fill="#ece6d6" opacity="0.8" transform="rotate(-7 358 245)" />
      <rect x="392" y="244" width="30" height="38" fill="#ece3d0" stroke="#4a3221" strokeWidth="3" />
      <rect x="399" y="251" width="16" height="20" fill="#5b6a52" />
      <polygon points="186,252 230,248 236,296 190,300" fill="#f3f0e8" opacity="0.85" />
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

// `beat` picks a still of its own where one exists (the contact desk shares the door's scale step).
export default function Still({ step, beat }) {
  return stills[beat] || stills[step] || null;
}
