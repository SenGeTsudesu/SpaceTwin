export function Scene({indoor,day}:{indoor:boolean,day:number}){
 return <>
 <defs>
  <pattern id="cells" width="27" height="19" patternUnits="userSpaceOnUse">
   <rect width="25" height="14" fill="#204e71" stroke="#5086a3" strokeWidth=".7"/>
   <path d="M8 0V14M17 0V14M0 7H25" stroke="#477592" strokeWidth=".55"/>
  </pattern>
 </defs>
 {indoor?<g stroke="#829da9" strokeWidth="7" fill="#263744">
 <rect x="80" y="58" width="840" height="466"/>
 <path d="M355 58V185M355 244V380M355 440V524M80 298H355M645 58V197M645 249V382M645 442V524M645 289H920" fill="none"/>
 {['主卧','客厅','厨房','卫生间','次卧'].map((v,i)=><text key={v} x={[210,505,775,775,226][i]} y={[112,216,122,368,368][i]}>{v}</text>)}
 </g>:<>
 {Array.from({length:34},(_,i)=><ellipse key={i} cx="120" cy="315" rx={i*33+55} ry={i*17+60} transform="rotate(-22 120 315)" stroke="#34524d" fill="none" opacity=".55"/>)}
 <path d="M-120 230Q380 347 1200 250M360 -80L353 670M650 -80L635 670" stroke="#566359" strokeWidth="12" fill="none"/>
 {[0,1,2,3,4,5].map(i=><g key={i} transform={'translate('+(84+i%3*287)+' '+(62+Math.floor(i/3)*248)+')'}>
 <rect width="258" height="210" rx="5" fill="#132937" stroke="#658d94" strokeDasharray="6 4"/>
 <text x="39" y="24">{'A0'+(i+1)}</text>
 <rect x="10" y="36" width="238" height={Math.max(0,Math.min(166,(day+4-i*2)*17))} fill="url(#cells)"/>
 </g>)}</>}
 </>
}
