import {memo} from "react";
import {walkDetails,type Landscape} from "../lib/landscape";
import {paintingHeight,width} from "../lib/motion";

// Two 110 × 140 details of the original snow-day and winter illustrations.
// Clip around the actual threads, leaving the muzzle and ears in the painting.
// The hanging ends are joined behind the knot so only they catch the breeze.
function Scarf({fabric}:{fabric:"cotton"|"wool"}){
  const wool=fabric==="wool";
  const texture=<image width="110" height="140" href={"/walk/"+fabric+".webp"}/>;
  return <g transform="translate(1090 600)" className="red-scarf">
    <defs>
      <clipPath id="collar">
        <path d={wool
          ? "M13 46 Q32 57 52 37 L59 35 Q68 33 70 14 Q78 18 77 20 Q88 24 85 37 Q84 48 72 58 L66 55 Q46 74 34 74 Q14 73 17 60 Q12 55 13 46Z"
          : "M18 49 Q32 62 55 44 Q64 37 65 29 Q76 14 87 39 L78 36 L67 32 Q61 61 35 90 Q23 82 21 67Z"}/>
      </clipPath>
      {wool && <clipPath id="tassels">
        <path d="M43 67 L65 51 Q78 72 87 90 L88 95 L103 112 L100 117 L85 104 L95 119 L91 123 L76 108 L87 124 L84 126 L69 111 L78 123 L76 127 L68 117 L72 130 L67 132 L61 116 L65 131 L60 134 Q53 127 52 111 Q44 97 43 67Z"/>
      </clipPath>}
    </defs>
    {wool && <g className="fringe"><g clipPath="url(#tassels)">{texture}</g></g>}
    <g clipPath="url(#collar)">{texture}</g>
  </g>
}

// Hinge each wing at the thorax. The body and antennae stay in place.
function Butterfly(){
  const art=<image href="/walk/butterfly.webp" x="-38" y="-38" width="76" height="76"/>;
  return <g className="visitor">
    <defs>
      <clipPath id="left-wing"><path d="M-38-38H-14L-2-14V38H-38Z"/></clipPath>
      <clipPath id="right-wing"><path d="M38-38H14L2-14V38H38Z"/></clipPath>
      <clipPath id="thorax"><path d="M-15-38H15L3-14V38H-3V-14Z"/></clipPath>
    </defs>
    <g className="wing" clipPath="url(#left-wing)">{art}</g>
    <g className="wing" clipPath="url(#right-wing)">{art}</g>
    <g clipPath="url(#thorax)">{art}</g>
  </g>
}

export const OnThePath=memo(function OnThePath({view}:{view:Landscape}){
  const {fabric,sprite}=walkDetails(view);
  const flies=sprite==="bee" || sprite==="butterfly";
  const size={robin:83,hedgehog:113,bee:57,butterfly:76}[sprite];
  // The path stays in view even when a phone crops both ends of the bridge.
  const x=flies?1005:1002, y=flies?590:742;
  return <svg aria-hidden="true" className="path-friends" viewBox={`0 0 ${width} ${paintingHeight}`} preserveAspectRatio="none">
    {fabric && <Scarf fabric={fabric}/>}
    <g transform={`translate(${x} ${y})`}>
      {!flies && <ellipse className={sprite+"-shadow"} cx="2" cy="-3" rx={size*.49} ry="7" fill="#321b23" opacity=".36"/>}
      <g className={sprite}>
        {sprite==="butterfly" ? <Butterfly/> :
          <image className="visitor" href={"/walk/"+sprite+".webp"} width={size} height={size}
            x={-size/2} y={flies?-size/2:sprite==="hedgehog"?-size*.85:-size*.93}/>}
      </g>
    </g>
  </svg>
});
