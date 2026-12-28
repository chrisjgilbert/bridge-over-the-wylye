import {memo,useId} from "react";

function Bogie({x}:{x:number}){
  return <g transform={`translate(${x} 0)`}>
    {[0,24].map(k=><g key={k}><circle cx={k} cy="49" r="6.1" fill="#121d29" stroke="#73828a"/><circle cx={k} cy="49" r="2.6" fill="#849399"/></g>)}
    <rect x="-6" y="44" width="36" height="5" fill="#293643" rx="1.5"/>
    <path d="M4 47h16" stroke="#697580" strokeDasharray="1 1" strokeWidth="3"/>
  </g>
}
function Coach({cab,turbo,green,tail,swr,trainClass,flipMark}:{flipMark:boolean;cab:boolean;turbo:boolean;green:boolean;tail:boolean;swr:boolean;trainClass?:string}){
  const body=green?"#0b4d47":swr?"#c6d0d5":"#385574";
  const positions=turbo?[7,25,62,80,98,116,134,152,188,206,224]:[7,41,60,79,98,117,136,155,174,193,228];
  return <g>
    <path d="M1 39H250V46H207V51H63V45H5Z" fill="#182c32"/>
    <Bogie x={23}/><Bogie x={208}/>
    <rect x="92" y="45" width="37" height="7" fill="#44525a" rx="1"/>
    <rect x="134" y="45" width="47" height="7" fill="#3f4f51" rx="1"/>
    <path d={cab?"M4 7Q6 2 14 2H236Q248 2 252 10L261 30V41L255 44H4Z":"M4 8Q4 2 15 2H246Q256 2 256 8V44H4Z"} fill={body} stroke="#162935" strokeWidth="1.1"/>
    <path d="M4 8Q5 2 13 2H237L248 8" fill="#61747a"/>
    <rect x="30" y="0" width="38" height="3" rx="1.5" fill="#485963"/>
    <path stroke="#f1a15a" strokeWidth="1.7" d="M4 8H249"/>
    <path stroke="#96bdb5" strokeWidth=".8" d="M5 11H248"/>
    <path fill="#0e292c" d="M5 13H246V29H5Z"/>
    {positions.map((x,i)=><g key={x}>
      <rect x={x} y="14" width="16" height="13" rx="2" fill="#8ca9ae"/>
      <rect className="pane" x={x+1} y="15" width="14" height="11" rx="1.5" fill={i%3===2?"#efa856":"#ffdc8f"}/>
      <path d={`M${x+1} 24l7-9h6l-8 11h-5`} opacity=".45" fill="#fff5d3"/>
      <path d={`M${x} 26h16M${x+8} 15v11`} stroke="#1c3845" strokeWidth="1.25"/>
    </g>)}
    {(turbo?[43,170]:[25,211]).map(x=><g key={x}>
       <rect x={x} y="12" width="16" height="31" rx="1" fill="#c5cecc" stroke="#273e46"/>
       <path d={`M${x+8} 13V42`} stroke="#3b595c"/><path d={`M${x+4} 15v11m8-11v11`} strokeWidth="5" stroke="#243646"/>
    </g>)}
    {swr&&<g>
      <path d="M4 32H102L140 42H4Z" fill="#203959"/>
      <path d="M4 31H115L151 42H140L102 33H4Z" fill="#258cca"/>
      <path d="M160 33l10 4-10 4m16-8-10 4 10 4" stroke="#193755" strokeWidth="1.7" fill="none"/>
    </g>}
    {turbo&&trainClass==="165"&&[7,62,134,206].map(x=><path key={x} d={`M${x} 18h16`} stroke="#172f32" strokeWidth="1.6"/>)}
    {!turbo&&cab&&<path d="M239 9V41M238 11H223" stroke="#14222b" strokeWidth="2"/>}
    <path d="M4 41H250" stroke="#489183" strokeWidth="1.4"/>
    <path d="M4 44H253" stroke="#081923" strokeWidth="1.8"/>
    {green?<path transform={flipMark?"translate(234 0) scale(-1 1)":undefined} fill="none" stroke="#fbf2d8" strokeWidth="1.8" d="M107 33c-6-5-11 6-3 6 2 0 3-1 3-4h-4m5-4 3 8 3-7 3 7 3-8m2 9v-9h4a2.3 2.3 0 0 1 0 4.6h-4m4 0 4 4"/>:null}
    {cab&&<g>
      <path fill="#f4b338" d={turbo?"M243 7h7q13 14 12 33l-7 4h-14l5-15Z":"M243 6h9q5 0 6 8l3 26-4 4h-11Z"}/>
      <path fill="#112838" d={turbo?"M243 10h10l7 17h-14Z":"M244 10h13l2 17h-13Z"}/>
      <path d="M248 12h4l4 12" fill="#66868e"/>
      <path d="M244 43h15l-4 6h-14Z" fill="#2b3e48"/>
      <rect x="251" y="31" width="10" height="7" rx="3" fill="#273f48"/>
      <circle cx="258" cy="34" r="2.7" fill={tail?"#ff624c":"#fffae1"}/>
    </g>}
  </g>
}
export const Railcar=memo(function Railcar({reverse=false,trainClass,count=2,green=true,swr=false,compact=false}:{swr?:boolean;compact?:boolean;reverse?:boolean;trainClass?:string;count?:number;green?:boolean}){
  const n=compact?1:Math.min(6,Math.max(2,count)), width=260*n+4;
  const turbo=trainClass!=="158"&&trainClass!=="159"&&(!!trainClass||!swr);
  return <svg className="railcar" preserveAspectRatio="xMidYMax meet" aria-hidden="true" style={{transform:reverse?"scaleX(-1)":undefined}} viewBox={`0 -1 ${width} 58`}>
    <path d={`M14 31h${width-28}`} stroke="#2e3033" strokeWidth="25"/>
    {Array.from({length:n},(_,i)=><g key={i} transform={!compact&&i===0?"translate(262 0) scale(-1 1)":`translate(${i*260} 0)`}>
      <Coach flipMark={reverse!==(!compact&&i===0)} swr={swr} trainClass={trainClass} tail={!compact&&i===0} turbo={turbo} cab={i===0||i===n-1} green={green}/>
    </g>)}
  </svg>
});

function RedCoach(){
  return <g>
    <rect x="0" y="16" width="198" height="37" rx="4" fill="#73253b" stroke="#311931" strokeWidth="2"/>
    <rect x="1" y="23" width="196" height="19" fill="#fac579"/>
    <path fill="#152639" d="M-2 19Q-2 11 9 11H189Q200 11 200 19Z"/>
    <path d="M0 18Q0 13 11 13H187Q198 13 198 18" fill="none" stroke="#b2c8d9" strokeWidth="3"/>
    {[12,172].map((x,i)=><rect key={i} x={x} y="9" width="15" height="4" fill="#273142"/>)}
    <path d="M0 21H198M0 50H198" stroke="#e7a058" strokeWidth="1.5"/>
    {Array.from({length:11},(_,i)=><g key={i} transform={`translate(${i*17+7} 25)`}>
      <rect width="14" height="15" rx="2" fill="#4f3035"/>
      <rect className="pane" x="1.5" y="1.5" width="11" height="12" rx="1" fill={i%4===1?"#ffac39":"#ffea92"}/>
      <path d="M1 4h12" stroke="#a8492c"/>
      {i%3!==1&&<path d="M5 14q0-5 2-5a2 2 0 1 1 2 0q3 0 3 5" fill="#662f2c"/>}
    </g>)}
    <path d="M8 52h182" stroke="#12192d" strokeWidth="5"/>
    <g transform="translate(0 9)"><Bogie x={14}/><Bogie x={159}/></g>
  </g>
}
function RedPair(){
  return <>
    <g transform="translate(2 0)"><RedCoach/></g>
    <g transform="translate(208 0)"><RedCoach/></g>
  </>
}
export const ChristmasTrain=memo(function ChristmasTrain({compact=false,parcels=false}:{compact?:boolean;parcels?:boolean}){
  const enamel=useId();
  return <svg className="heritage" viewBox={compact?"410 -6 320 72":"0 -6 725 72"} aria-hidden="true">
    <defs>
      <linearGradient id={enamel} x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#241e32"/><stop offset=".16" stopColor="#4d5963"/><stop offset=".24" stopColor="#3b7767"/><stop offset=".47" stopColor="#19534d"/><stop offset="1" stopColor="#0b1421"/>
      </linearGradient>
    </defs>
    <g fill="#281c25" stroke="#181822" strokeWidth=".9">
      <path d="M4 52H517V57H4Z" opacity=".52"/>
      <path d="M1 44h-6v5H2M515 50h202v4H515Z"/>
    </g>
    <path d="M12 48H715" stroke="#080f23" strokeWidth="5"/>
    <RedPair/>
    {parcels&&[0,1,2].map(i=><g key={i} transform={`translate(${425+28*i} ${i===1?-10:-3})`}>
      <rect width="25" height="25" fill={["#c73729","#d8a856","#348067"][i]} stroke="#452429"/>
      <path d="M0 6H25M12 0V25M12 0Q-1 -12 12 -5Q25 -12 12 0" stroke="#fff1ad" strokeWidth="3" fill="none"/>
    </g>)}
    <path d="M417 21q58-20 98 0" fill="#233045"/>
    <rect x="416" y="20" width="95" height="29" fill="#163e3a" stroke="#091928" strokeWidth="2"/>
    <rect x="421" y="24" width="85" height="20" fill="none" stroke="#e2b66e"/>
    <path d="M426 24h80" stroke="#e7ac5e" opacity=".5"/>
    <text x="464" y="39" fill="#ffdb92" fontSize="14" letterSpacing="4" textAnchor="middle" fontFamily="serif" fontWeight="bold">G W</text>
    <g transform="translate(0 9)"><Bogie x={429}/><Bogie x={474}/></g>
    <path d="M523 45V9H573V45Z" fill="#82242b" stroke="#491524" strokeWidth="2"/>
    <path d="M520 7q5-5 15-5h28q12 0 14 5v4h-57" fill="#10263c"/>
    <path d="M523 9V40h48V9" fill="none" stroke="#e2aa51" strokeWidth="1"/>
    <path d="M520 7h57" stroke="#dfae67" strokeWidth="2"/>
    <rect x="530" y="14" width="36" height="23" rx="4" fill="#ffbc56" stroke="#2e1826" strokeWidth="3"/>
    <path d="M548 14v24" stroke="#581326" strokeWidth="3"/>
    <path d="M534 37v-7l4-3q-6-5 1-6h6v2h-2q2 4-2 5l4 9" fill="#262031"/>
    <path d="M592 19V9Q601 0 610 9V19M635 18V11Q644 4 653 11V18" fill="#c37d37" stroke="#443238" strokeWidth="2"/>
    <path d="M673 17V6L668 0V-3H693V0L688 6V17" fill="#17192a"/>
    <path d="M678 6v8" stroke="#949996" strokeWidth="1.3"/>
    <path d="M669 -1h23" stroke="#daa55b" strokeWidth="3"/>
    <rect x="568" y="15" width="140" height="32" rx="8" fill={`url(#${enamel})`} stroke="#112236" strokeWidth="2"/>
    {[574,586,617,650,674].map(x=><path key={x} d={`M${x} 16v30`} stroke="#f1c588" strokeWidth="2.5"/>)}
    <path d="M578 25H676M580 36h95" stroke="#fcd581" strokeWidth="1" opacity=".73"/>
    <rect x="606" y="29" width="34" height="8" rx="2" fill="#8e332c" stroke="#efc26d"/>
    <text x="623" y="35.3" fontWeight="bold" fontFamily="serif" fontSize="6.6" letterSpacing="1.4" textAnchor="middle" fill="#fff1bf">WYLYE</text>
    <rect x="678" y="15" width="28" height="32" rx="5" fill="#16212d"/>
    <path d="M520 46h199" stroke="#972834" strokeWidth="6"/>
    <path d="M520 43h196" stroke="#f9bd55" strokeWidth="2"/>
    <path d="M703 44h17v6h-17Z" fill="#bd3e25" stroke="#60242a"/>
    <path d="M717 46h8m-1-4v8" stroke="#20252b" strokeWidth="2.5"/>
    <path d="M690 48h23l10 12h-16" fill="#25212b"/>
    {[535,568,600,632,664,693].map((x,i)=>{
      const r=i<1||i>4?8:14;
      return <g key={x} transform={`translate(${x} ${64-r})`}>
       <circle r={r} fill="#1d1e27" stroke="#202633" strokeWidth="2"/>
       <circle r={r-2} fill="none" stroke="#b45135" strokeWidth="2"/>
       <g className={r===14?"driver":"pilot"}>{[0,45,90,135].map(deg=><path key={deg} d={`M${2-r} 0H${r-2}`} transform={`rotate(${deg})`} stroke="#d26946" strokeWidth="1.4"/>)}<path d={r===14?"M-8 -7q-6 7 0 14l4-4V-3Z":"M-4 -4q-4 4 0 8l2-2v-4Z"} fill="#a75239"/></g>
       <circle r="3" fill="#edd093"/>
      </g>
    })}
    <path d="M675 51h21v8h-21Z" fill="#2d343b" stroke="#151829"/>
    <path d="M681 53h12" stroke="#d0bb8a"/>
    <g className="side-rod">
      <path d="M568 50H664" stroke="#302126" strokeWidth="5.4"/>
      <path d="M568 50H664" stroke="#f5db9f" strokeWidth="2.8"/>
      {[568,600,632,664].map(x=><circle key={x} cx={x} cy="50" r="2.7" fill="#c38b46" stroke="#513b35"/>)}
    </g>
    <path className="piston" d="M632 50L684 55" stroke="#e7ece7" strokeWidth="3.3"/>
    <circle cx="9" cy="44" r="3.2" fill="#d43831" stroke="#451719"/>
    <circle cx="9" cy="44" r="1.6" fill="#fff0b8"/>
    <circle cx="711" cy="31" r="6.2" fill="#ffc958"/>
    <circle cx="712" cy="31" r="4.5" fill="#fffbe4"/>
  </svg>
});

export const GoodsTrain=memo(function GoodsTrain({reverse,stone,engineering=false,containers=false,compact=false,long=false}:{containers?:boolean;engineering?:boolean;compact?:boolean;reverse:boolean;stone:boolean;long?:boolean}){
  const wagons=long?12:compact?1:3,w=wagons*145+228;
  return <svg className="railcar" aria-hidden="true" viewBox={`0 -1 ${w} 58`} preserveAspectRatio="xMidYMax meet"
    style={{transform:reverse?"scaleX(-1)":undefined}}>
    <path stroke="#222c35" strokeWidth="5" d={`M6 42H${w-10}`}/>
    {Array.from({length:wagons},(_,i)=><g key={i} transform={`translate(${145*i},0)`}>
      <Bogie x={16}/><Bogie x={104}/>
      {containers?<g>
        <rect x="6" y="7" width="132" height="34" rx="1" fill={["#286c7e","#ad4328","#d9a449"][i%3]} stroke="#272d3b"/>
        <path d="M11 24H135" stroke="#1b282d" strokeWidth="30" strokeDasharray="2 5" opacity=".36"/>
        <rect x="17" y="13" width="30" height="10" fill="#fff0c7"/>
      </g>:engineering?<g>
        <path d="M7 33H137V40H7Z" fill="#b5742b" stroke="#44342c"/>
        <path d="M10 26H133M12 21H130M14 16H128" stroke="#485055" strokeWidth="4"/>
        <path d="M8 12V37M49 14V37M94 14V37M135 12V37M5 31H138" stroke="#efb538" strokeWidth="6"/>
        <path d="M6 33H138" stroke="#ffe9a3" strokeWidth="1.7"/>
      </g>:stone?<g>
        <path d="M9 19L26 13 38 12 46 9 63 12 74 10 90 11 104 8 133 19Z" fill="#706456"/>
        <path d="M10 18L33 14 45 11 50 15 66 14 74 11 98 15 107 10 120 14 131 18Z" fill="#bfb299"/>
        <path d="M6 17H138L120 40H26Z" stroke="#414040" fill={i%2?"#8a9493":"#627879"}/>
        <path d="M6 17H138M24 21l10 17m12-17 5 17m20-17v17m23-17-4 17m27-17-9 17" stroke="#cdd0b8" strokeWidth="3"/>
      </g>:<g>
        <rect x="6" y="14" width="132" height="27" rx="2" stroke="#3f3430" fill={["#7e4a39","#446068","#a4603a"][i%3]}/>
        <path d="M8 16H136M9 25H135M9 32H135" stroke="#f4cc98" opacity=".4"/>
        <path d="M11 15v25l39-25v25m43-25v25l40-25v25M72 15v25" stroke="#332f30" fill="none" strokeWidth="3"/>
        <rect x="98" y="21" width="17" height="8" fill="#e4d5ae"/>
      </g>}
      <path d="M4 42H140" stroke="#273338" strokeWidth="5"/>
      {!i&&<circle cx="4" cy="37" r="3" fill="#ee5035"/>}
    </g>)}
    <g transform={`translate(${145*wagons},0)`}>
      <Bogie x={26}/><Bogie x={172}/>
      <path d="M5 41V21L14 6H208L222 22V42Z" fill="#a93f2c" stroke="#3f3032" strokeWidth="2"/>
      <path d="M9 10L16 3H43L50 0H177L188 4H207L213 10Z" fill="#39454c"/>
      <path d="M9 12H209M8 36H220" stroke="#ecac57" strokeWidth="2"/>
      <path d="M6 21L14 9H36V38H5ZM187 9H209L222 21V38H187Z" fill="#efb347"/>
      <path d="M8 22L15 12H32V24H8ZM191 12H208L219 24H191Z" fill="#233d49"/>
      <path d="M198 13H205L211 22H204ZM19 13H27L20 23H12Z" fill="#8cabad"/>
      <path d="M48 17h129v15H48Z" fill="#3e3332"/>
      <path d="M49 24H177" stroke="#916351" strokeWidth="13" strokeDasharray="2 3"/>
      <path d="M89 16H139L123 32H73Z" fill="#c25637"/>
      <path d="M96 19H129L124 23H91ZM89 25H122L118 29H85Z" fill="#f5c76e"/>
      <path d="M2 42H224M73 48H147" stroke="#212d36" strokeWidth="7"/>
      <circle cx="219" cy="32" r="4" fill="#fff5b7"/>
    </g>
  </svg>
});
