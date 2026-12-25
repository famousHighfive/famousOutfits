export default function MeasureDiagram({ zone }: { zone: 'haut' | 'bas' }) {
  return (
    <svg viewBox="0 0 220 300" className="w-full max-w-[220px] mx-auto" role="img" aria-label={zone === 'haut' ? 'Schéma des zones à mesurer pour le haut' : 'Schéma des zones à mesurer pour le bas'}>
      <rect width="220" height="300" rx="24" fill="#F8EEE9" />
      <circle cx="110" cy="42" r="22" fill="#D8CBD1" />
      <path d="M78 70 Q110 55 142 70 L154 142 L132 150 L128 222 L92 222 L88 150 L66 142 Z" fill="#D8CBD1" />
      <path d="M92 222 L128 222 L142 282 L120 282 L110 240 L100 282 L78 282 Z" fill="#D8CBD1" />
      {zone === 'haut' ? (
        <g stroke="#8A3B5C" strokeWidth="3" fill="none" strokeLinecap="round">
          <path d="M88 58 Q110 48 132 58" /><path d="M78 76 L142 76" /><path d="M80 120 Q110 108 140 120" /><path d="M84 154 Q110 145 136 154" /><path d="M66 96 L54 148 M154 96 L166 148" />
        </g>
      ) : (
        <g stroke="#8A3B5C" strokeWidth="3" fill="none" strokeLinecap="round">
          <path d="M84 154 Q110 145 136 154" /><path d="M86 190 Q110 180 134 190" /><path d="M91 220 L102 278 M129 220 L118 278" /><path d="M88 164 L132 164" />
        </g>
      )}
      <text x="110" y="296" textAnchor="middle" fontSize="10" fill="#7C6B75">Schéma indicatif — mesurez sans serrer</text>
    </svg>
  )
}
