import {memo} from "react";

// The two unobstructed carriages from the original illustration. Use the
// cab at both ends and repeat the saloon to match a reported formation.
const sheet="/scenes/richmond-train.webp";
const cab=446, saloon=382;
export const paintedLength=(count:number)=>cab*2+(count-2)*saloon;

function DrivingCar({left=false}:{left?:boolean}){
  return <g transform={left?"translate(446 0) scale(-1 1)":undefined}>
    {/* Clip in the sheet's own coordinates. Offsetting the image inside
        a clipped group moves the reference box as well as the pixels. */}
    <g transform="translate(-382 0)">
      <image href={sheet} width="830" height="102"
        style={{clipPath:"polygon(382px 13px,392px 6px,739px 3px,773px 4px,790px 8px,805px 18px,819px 37px,826px 57px,826px 76px,822px 88px,790px 88px,783px 99px,382px 99px)"}}/>
    </g>
    {left && <svg x="208" y="54" width="177" height="15" viewBox="590 54 177 15"
      transform="translate(593 0) scale(-1 1)">
      <image href={sheet} width="830" height="102"/>
    </svg>}
  </g>;
}

export const PaintedTrain=memo(function PaintedTrain({count,reverse=false,scene=false}:{count:number;reverse?:boolean;scene?:boolean}){
  const length=paintedLength(count);
  return <svg className="railcar painted-train" aria-hidden="true" viewBox={`0 0 ${length} 100`} preserveAspectRatio={scene?"none":"xMidYMax meet"}>
    <g>
      <DrivingCar left/>
      {Array.from({length:count-2},(_,i)=>
        <svg key={i} x={cab+i*saloon} width={saloon+1} height="100" viewBox="0 0 383 100">
          <image href={sheet} width="830" height="102" style={{clipPath:"polygon(0 14px,11px 6px,371px 5px,382px 13px,382px 99px,0 99px)"}}/>
        </svg>)}
      <g transform={`translate(${length-cab} 0)`}><DrivingCar/></g>
    </g>
    <circle cx={reverse?7:length-7} cy="62" r="4" fill="#fff7bc"/>
    <circle cx={reverse?length-7:7} cy="62" r="4" fill="#ca412c"/>
  </svg>;
});
