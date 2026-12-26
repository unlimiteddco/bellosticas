import s from "./detalle.module.css";

/** Elementos decorativos de las fichas de ejemplo, sin peticiones de imagen adicionales. */
export function Agenda() {
  return (
    <svg className={s.ilustracion} viewBox="0 0 220 240" fill="none" aria-hidden>
      <defs>
        <linearGradient id="papel-agenda" x2=".8" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#bda2ff" />
        </linearGradient>
        <linearGradient id="tapa-agenda" x2=".85" y2="1">
          <stop stopColor="#daacff" />
          <stop offset="1" stopColor="#7939ee" />
        </linearGradient>
      </defs>
      <circle cx="128" cy="122" r="102" stroke="#dac4ff" strokeOpacity=".22" strokeDasharray="2 5"/>
      <circle cx="128" cy="122" r="87" stroke="#dac4ff" strokeOpacity=".25"/>
      <path d="M37 46v14m-7-7h14m139 139v14m-7-7h14" stroke="#dcc9ff" />
      <g transform="rotate(12 124 120)">
        <rect x="57" y="58" width="136" height="135" rx="18" fill="#6f46db" />
        <rect x="57" y="54" width="136" height="135" rx="18" fill="#9e7bfa" />
        <rect x="57" y="49" width="136" height="135" rx="18" fill="url(#papel-agenda)" />
        <path d="M57 67q0-18 18-18h100q18 0 18 18v21H57z" fill="url(#tapa-agenda)" />
        {[87, 162].map(x => (
          <g key={x}>
            <circle cx={x} cy="65" r="9" fill="#6136ac"/>
            <rect x={x-5} y="35" width="10" height="35" rx="5" fill="#2f1f48"/>
            <rect x={x-4} y="36" width="4" height="31" rx="2" fill="#8f77c7"/>
          </g>
        ))}
        {[0,1,2].map(row => [0,1,2,3].map(col => (
          <rect key={col} x={76+28*col} y={101+25*row} width="15" height="13" rx="3"
            fill={row === 1 && col === 1 ? "#6c32d6" : "#694a9c"} opacity={row === 1 && col === 1 ? 1 : .28}/>
        )))}
      </g>
      <g className={s.marcaEjemplo}>
        <circle cx="154" cy="167" r="32" fill="#281345" fillOpacity=".28"/>
        <circle cx="154" cy="162" r="30" fill="#301455" stroke="#e4d7ff" strokeWidth="3"/>
        <path d="m141 162 9 9 17-18" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
    </svg>
  );
}
