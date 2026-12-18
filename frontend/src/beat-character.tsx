import { useId } from 'react'

export type BeatMood = 'idle' | 'happy' | 'excited' | 'thinking' | 'listening' | 'speaking' |
  'confused' | 'skeptical' | 'surprised' | 'celebrating' | 'sleeping'

const expressions: Record<BeatMood, {eyes: string; mouth: string}> = {
  idle: {eyes:'M179 134v8 M221 134v8', mouth:'M192 163q8 7 16 0'},
  happy: {eyes:'M173 140q6-10 12 0 M215 140q6-10 12 0', mouth:'M188 160q12 13 24 0'},
  excited: {eyes:'M172 136l7-6 7 6 M214 136l7-6 7 6', mouth:'M187 159q13 17 26 0z'},
  thinking: {eyes:'M174 136h10 M218 132l7 3', mouth:'M194 165h11 m5 0h2'},
  listening: {eyes:'M178 131v11 M222 131v11', mouth:'M196 164h8'},
  speaking: {eyes:'M179 134v8 M221 134v8', mouth:'M188 159q12-5 24 0q0 13-12 13t-12-13z'},
  confused: {eyes:'M173 133l10 5 M215 138l11-5', mouth:'M189 167q6-7 10 0t11-1'},
  skeptical: {eyes:'M174 138h11 M215 139l11-4', mouth:'M192 166l16-3'},
  surprised: {eyes:'M179 131v13 M221 131v13', mouth:'M206 163a6 7 0 1 1-12 0 6 7 0 1 1 12 0z'},
  celebrating: {eyes:'M171 140l8-9 8 9 M213 140l8-9 8 9', mouth:'M186 159q14 17 28 0z'},
  sleeping: {eyes:'M173 138q6 5 12 0 M215 138q6 5 12 0', mouth:'M203 163a3 4 0 1 1-6 0 3 4 0 1 1 6 0z'},
}

const tensionRods = [
  [116,61,193,52], [100,70,171,63], [87,82,149,80], [75,106,132,106],
  [70,139,124,139], [75,172,127,174], [86,205,138,207], [108,229,160,230],
]

export function BeatCharacter({mood='idle', miniature=false}: {mood?: BeatMood; miniature?: boolean}) {
  const id = useId()
  const paint = (name: string) => 'url(#' + id + '-' + name + ')'
  const face = expressions[mood]
  return <svg className="beat-character" data-mood={mood} data-mini={miniature || undefined} viewBox="0 0 340 326" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+'-shell'} x1="0" y1="0" x2=".16" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0" stopColor="#111d32"/><stop offset=".17" stopColor="#49627b"/>
        <stop offset=".3" stopColor="#243850"/><stop offset=".54" stopColor="#111e35"/>
        <stop offset=".76" stopColor="#07101f"/><stop offset="1" stopColor="#263650"/>
      </linearGradient>
      <linearGradient id={id+'-silver'} x1="0" y1="0" x2=".68" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0" stopColor="#556579"/><stop offset=".14" stopColor="#d9e4ed"/>
        <stop offset=".26" stopColor="#f7faff"/><stop offset=".39" stopColor="#8294a5"/>
        <stop offset=".57" stopColor="#3d4b5c"/><stop offset=".77" stopColor="#99a9b9"/>
        <stop offset="1" stopColor="#283548"/>
      </linearGradient>
      <linearGradient id={id+'-gold'} x1="0" y1="0" x2=".52" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0" stopColor="#fff0ae"/><stop offset=".2" stopColor="#f4c542"/>
        <stop offset=".44" stopColor="#ab792b"/><stop offset=".62" stopColor="#4b3416"/>
        <stop offset=".84" stopColor="#e4b64c"/><stop offset="1" stopColor="#765322"/>
      </linearGradient>
      <radialGradient id={id+'-head'} cx=".32" cy=".25" r=".83">
        <stop offset="0" stopColor="#506987"/><stop offset=".54" stopColor="#243a57"/><stop offset="1" stopColor="#0e172a"/>
      </radialGradient>
      <linearGradient id={id+'-display'} x1="0" y1="0" x2=".3" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0" stopColor="#112744"/><stop offset=".56" stopColor="#071a2d"/><stop offset="1" stopColor="#12253b"/>
      </linearGradient>
      <radialGradient id={id+'-shadow'}><stop stopColor="#02050a" stopOpacity=".88"/><stop offset="1" stopColor="#02050a" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="174" cy="298" rx="130" ry="22" fill={paint('shadow')}/>
    <g className="beat-character-rig">
      {/* Articulated legs and arms tuck behind the drum's rear hoop. */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M139 218l-13 42-7 15m101-55 4 39 10 13" stroke="#09121f" strokeWidth="18"/>
        <path d="M139 218l-13 42-7 15m101-55 4 39 10 13" stroke={paint('silver')} strokeWidth="10"/>
        <path d="M75 147l-31 28-19-16m248-21 21 26 18-14" stroke="#090f1a" strokeWidth="15"/>
        <path d="M75 147l-31 28-19-16m248-21 21 26 18-14" stroke={paint('silver')} strokeWidth="8"/>
        <path d="M23 162q-11-5-9-14l8-4 7 8m284 0 5-13 8 3q5 7-2 15" stroke={paint('gold')} strokeWidth="6"/>
      </g>
      <g fill={paint('gold')} stroke="#0e1929" strokeWidth="2">
        <circle cx="44" cy="175" r="7"/><circle cx="294" cy="164" r="7"/>
        <circle cx="126" cy="260" r="7"/><circle cx="224" cy="259" r="7"/>
      </g>
      <path d="M122 268q-9-1-18 6l-14 7q-5 3-2 9l34 3 10-8 1-14zM229 266l-8 6 3 14 12 7 31-6q4-5-3-10l-18-5z"
        stroke="#101b2d" strokeWidth="2" fill={paint('silver')}/>
      <path d="M91 285l26 1m118 0 25-4" stroke="#f4c542" strokeWidth="2" strokeLinecap="round"/>
      <g className="beat-character-shell">
        <path d="M116 57l76-8c46-4 84 35 92 83 10 57-15 102-57 114l-96-5c-39-5-65-42-69-83-5-50 15-87 54-101Z"
          fill={paint('shell')} stroke="#0a1220" strokeWidth="4"/>
        <ellipse cx="119" cy="149" rx="56" ry="91" transform="rotate(-9 119 149)" fill="none" stroke={paint('gold')} strokeWidth="5"/>
        <path d="M118 60q-21 8-35 29t-17 52q0 75 59 97" fill="none" stroke={paint('silver')} strokeWidth="2"/>
        <path d="M72 122l65-6m-66 41 61 0m-48 34 52 5" stroke="#597189" strokeOpacity=".42" strokeWidth="1"/>
        {tensionRods.map(([x1,y1,x2,y2]) => <g key={x1+'-'+y1}>
          <path d={'M'+x1+' '+(y1+2)+'L'+x2+' '+(y2+2)} stroke="#0a101b" strokeWidth="5" strokeLinecap="round"/>
          <path d={'M'+x1+' '+y1+'L'+x2+' '+y2} stroke={paint('silver')} strokeWidth="2.7" strokeLinecap="round"/>
          <rect x={x1-3} y={y1-4} width="12" height="8" rx="2.5" fill={paint('gold')} stroke="#192435" strokeWidth="1"/>
          <path d={'M'+(x1+2)+' '+(y1-2)+'h5'} stroke="#fff2b3" strokeOpacity=".65"/>
        </g>)}
        <path d="M80 150l31-2 2 17-30 3z" fill="#142538" stroke="#999eaa" strokeWidth="1"/>
        <path d="M88 158v4m4-7v9m4-10v10m4-9v7m4-5v3" stroke="#e4b54f" strokeWidth="1.4" strokeLinecap="round"/>
        <g transform="rotate(-9 201 150)">
          <ellipse cx="202" cy="151" rx="86" ry="102" fill="#0b1424" stroke="#101a2d" strokeWidth="5"/>
          <ellipse cx="201" cy="150" rx="83" ry="98" fill={paint('silver')} stroke="#8393a5" strokeWidth="1"/>
          <ellipse cx="201" cy="150" rx="77" ry="92" fill={paint('gold')} stroke="#293342" strokeWidth="1"/>
          <ellipse cx="201" cy="150" rx="70" ry="85" fill={paint('head')} stroke="#152238" strokeWidth="2.4"/>
          <ellipse cx="201" cy="150" rx="66" ry="81" fill="none" stroke="#eaf0f8" strokeOpacity=".17" strokeWidth="1"/>
          <path d="M150 103q12-27 36-32m-41 113q13 29 38 39m70-32q18-25 13-59" fill="none" stroke="#a8c0d8" strokeOpacity=".34" strokeWidth="1.1"/>
          {Array.from({length:10}, (_,i) => {
            const theta = i * Math.PI / 5
            const x = 201 + 80 * Math.sin(theta)
            const y = 150 + 95 * Math.cos(theta)
            return <g key={i}><circle cx={x} cy={y} r="2.7" fill="#162237" stroke={paint('silver')} strokeWidth="1"/>
              <path d={'M'+(x-1.05)+' '+y+'h2.1'} stroke="#ced9e5" strokeWidth=".7"/></g>
          })}
          <path d="M151 123q9-11 25-11h48q16 0 26 11l7 18q3 14-6 29l-9 10q-5 5-19 7h-45q-15-2-21-8l-9-13q-8-13-4-27z"
            fill={paint('display')} stroke="#94aac2" strokeOpacity=".78" strokeWidth="1.25"/>
          <path d="M154 126q9-9 21-9h50q13 0 22 9" fill="none" stroke="#c6deec" strokeOpacity=".35" strokeWidth="1.2"/>
          <path d="M150 147h8m-8 6h5m89-6h8m-5 6h5m-75 27h48" stroke="#81aadb" strokeOpacity=".54" strokeWidth=".9" strokeLinecap="round"/>
          <path d="M203 199h19m-38 0h13m-9 5h25" stroke="#e8c161" strokeOpacity=".75" strokeWidth="1.1" strokeLinecap="round"/>
          <g className="beat-digital-face" key={mood} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path className="beat-eyes" d={face.eyes} strokeWidth="5.2"/>
            <path className="beat-mouth" d={face.mouth} strokeWidth="3"/>
          </g>
        </g>
      </g>
    </g>
    {mood === 'celebrating' && <g className="beat-sparks" stroke="#f4c542" strokeWidth="2.2" strokeLinecap="round">
      <path d="M66 68h14m-7-7v14m232 35h12m-6-6v12m-36-68h9m-4.5-4.5v9"/>
    </g>}
  </svg>
}
