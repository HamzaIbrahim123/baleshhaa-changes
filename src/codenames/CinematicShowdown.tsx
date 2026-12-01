import type {CSSProperties} from 'react';
import type {victoryScene} from './gameEvents';
type Scene=ReturnType<typeof victoryScene>;
type Team='red'|'blue';
const label=(team:Team)=>team==='red'?'الأحمر':'الأزرق';
function Agent({team,side,armed,trap=false}:{team:Team;side:'winner'|'loser';armed:boolean;trap?:boolean}){
 const warm=team==='red',base=warm?'#9d2e43':'#19517c',light=warm?'#ea8290':'#80c4ed',dark=warm?'#3c1422':'#102c49';
 const id='cn55-'+side;
 return <g className={'cn55-agent cn55-agent-'+side} style={{'--agent-color':light} as CSSProperties}>
 <defs><linearGradient id={id+'coat'} x1="0" y1="0" x2="1" y2="1"><stop stopColor={light}/><stop offset=".35" stopColor={base}/><stop offset="1" stopColor={dark}/></linearGradient><linearGradient id={id+'skin'} x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#e8c19c"/><stop offset="1" stopColor="#98694c"/></linearGradient></defs>
 <ellipse cx="0" cy="325" rx="95" ry="13" fill="#000" opacity=".4"/>
 {/* Tailored coat, articulated limbs, shaded face, not a card portrait. */}
 <path d="M-45 163 Q-57 208 -48 263 L-67 315 Q-55 324 -33 319 L-4 259 L8 216 L19 265 L32 318 Q53 325 68 316 L55 251 L49 166Z" fill="#13202e" stroke={dark} strokeWidth="3"/>
 <path d="M-42 300 L-66 312 Q-74 319 -74 325 L-27 325 L-27 311 M32 303 L31 325 L77 325 Q77 315 61 312" fill="#0a111c" stroke="#314254" strokeWidth="2"/>
 <path d="M-22 53 Q-46 59 -62 91 L-70 154 L-52 207 Q-31 210 -10 196 L0 174 L15 196 Q43 209 64 201 L61 133 L57 88 Q45 64 22 53Z" fill={'url(#'+id+'coat)'} stroke={dark} strokeWidth="3"/>
 <path d="M-22 56 L-34 75 L-12 98 L-23 112 L-4 177 L16 103 L37 72 L22 56" fill="#1a2635" stroke={dark} strokeWidth="2"/>
 <path d="M-14 57 L0 69 L17 57 L5 112 L-3 135 L-10 99Z" fill="#dce3e7"/><path d="M-3 70 L5 70 L9 80 L1 111 L-7 81Z" fill={base}/>
 <path d="M-14 35 L-13 60 Q0 71 17 56 L18 32Z" fill={'url(#'+id+'skin)'}/>
 <path d="M-34 4 Q-37 -30 -9 -41 Q17 -48 35 -25 L39 -8 L33 10 L41 19 L29 25 L25 41 Q11 51 -8 40 L-22 24 Q-37 22 -34 4Z" fill={'url(#'+id+'skin)'} stroke="#5b413a" strokeWidth="1.5"/>
 <path d="M-36 5 Q-46 -21 -25 -39 Q-12 -51 13 -45 Q33 -43 43 -23 L35 -12 L22 -26 Q-4 -10 -23 -15 L-25 6Z" fill="#17212b"/>
 <path d="M-24 -8 L5 -9 L9 2 L30 -6 L35 -3 L29 9 L12 12 L6 5 L-15 11Z" fill="#111b28" stroke="#33485d" strokeWidth="1.5"/>
 <path d="M-14 -4 L2 -4 M14 0 L28 -3" stroke={light} strokeWidth="2" opacity=".8"/>
 <path d="M14 31 L25 30" stroke="#6a453e" strokeWidth="2" strokeLinecap="round"/>
 <path d="M-55 86 Q-78 108 -72 139 L-60 173 Q-54 184 -44 176 L-48 135 L-34 101" fill={'url(#'+id+'coat)'} stroke={dark} strokeWidth="3"/>
 <g className="cn55-arm"><path d="M43 81 Q62 81 68 105 L77 132 L111 117 Q124 115 127 127 L82 154 Q64 162 54 143 L36 109Z" fill={'url(#'+id+'coat)'} stroke={dark} strokeWidth="3"/><path d="M110 117 Q128 106 140 117 L144 128 Q130 138 116 133Z" fill={'url(#'+id+'skin)'}/>
 {armed&&<g><path d="M129 109 H172 Q176 109 176 114 V121 H149 L146 139 H134 L137 121 H129Z" fill="#25313f" stroke="#a4bac9" strokeWidth="1.4"/><path d="M132 112 H171" stroke="#d1e0ea" opacity=".6"/></g>}
 {trap&&<g><rect x="128" y="107" width="22" height="26" rx="5" fill="#172332" stroke="#91a6bd"/><circle cx="140" cy="115" r="4" fill="#f2c069"/></g>}
 </g>
 <path d="M-47 168 Q0 186 49 168" stroke="#b6c7d5" opacity=".3" fill="none"/>
 <path d="M-48 100 Q-44 140 -40 164 M41 89 Q52 110 51 137" fill="none" stroke={light} opacity=".45" strokeWidth="2"/>
 </g>
}
export default function CinematicShowdown({scene}:{scene:Scene}){
 const trap=scene.kind==='trap';
 return <div className={'cn55-scene cn55-'+scene.kind} aria-hidden="true" dir="ltr">
 <svg className="cn55-stage" viewBox="0 0 960 510" xmlns="http://www.w3.org/2000/svg">
 <defs><radialGradient id="cn55-halo"><stop stopColor="#47698b" stopOpacity=".45"/><stop offset="1" stopColor="#07101d" stopOpacity="0"/></radialGradient><linearGradient id="cn55-floor" x2="0" y2="1"><stop stopColor="#263e52"/><stop offset="1" stopColor="#07101b"/></linearGradient></defs>
 <rect width="960" height="510" fill="#0b1422"/><ellipse cx="480" cy="210" rx="440" ry="245" fill="url(#cn55-halo)"/>
 <path d="M0 400 L960 400 L960 510 L0 510Z" fill="url(#cn55-floor)"/><g stroke="#506d85" opacity=".23">{Array.from({length:13},(_,i)=><path key={i} d={'M480 385 L'+(i*90-60)+' 510'}/>)}<path d="M0 425 H960 M0 465 H960"/></g>
 <g fill="none" stroke="#8aa4bb" opacity=".15"><circle cx="480" cy="245" r="165"/><circle cx="480" cy="245" r="125"/><path d="M480 52 V438 M270 245 H690"/></g>
 <g transform="translate(285 76)"><Agent team={scene.winner} side="winner" armed={!trap}/></g>
 <g transform="translate(675 76) scale(-1 1)"><Agent team={scene.loser} side="loser" armed={false} trap={trap}/></g>
 {!trap?<g className="cn55-shot"><path d="M456 190 l20 -8 -5 10 22 2 -22 8 6 10 -21 -11 -14 3 4 -11Z" fill="#fff3c1"/><path d="M475 194 L570 205" stroke="#f6dc91" strokeWidth="3" opacity=".75"/><circle cx="590" cy="210" r="20" stroke="#ffe2a1" strokeWidth="3" fill="none"/></g>:<g className="cn55-trap"><rect x="448" y="260" width="64" height="45" rx="7" fill="#141d2c" stroke="#d97f83" strokeWidth="2"/><circle cx="480" cy="281" r="7" fill="#e49b76"/><g className="cn55-trap-burst" stroke="#e9ad83" fill="none"><circle cx="480" cy="281" r="30" strokeWidth="3"/><circle cx="480" cy="281" r="56" strokeWidth="2"/><path d="M480 214 V237 M480 326 V348 M413 281 H437 M523 281 H547" strokeWidth="4"/></g></g>}
 <g className="cn55-impact" fill="#f6dba1">{Array.from({length:14},(_,i)=><path key={i} d={'M '+(trap?480:585)+' '+(trap?280:205)+' l '+Math.cos(i*2.4)*45+' '+Math.sin(i*2.4)*45} stroke="#f6dba1" strokeWidth="2.5" strokeLinecap="round"/>)}</g>
 <text x="285" y="443" fill={scene.winner==='red'?'#ffadad':'#9bd4ff'} textAnchor="middle" fontSize="22" fontWeight="700" direction="rtl">الفريق {label(scene.winner)}</text>
 <text x="675" y="443" fill={scene.loser==='red'?'#ffadad':'#9bd4ff'} textAnchor="middle" fontSize="22" fontWeight="700" direction="rtl">الفريق {label(scene.loser)}</text>
 </svg>
 <div className="cn55-letterbox cn55-letterbox-top"/><div className="cn55-letterbox cn55-letterbox-bottom"/><div className="cn55-title"><small>{trap?'TRAP ACTIVATED':'FINAL SHOWDOWN'}</small><strong>{trap?'الفريق الخصم فعّل الفخ بنفسه':'المواجهة الأخيرة'}</strong></div><div className="cn55-verdict" dir="rtl">{trap?'فشلت مهمة الفريق '+label(scene.loser):'العميل '+label(scene.winner)+' حسم المواجهة'}</div><div className="cn55-flash"/>
 </div>
}
