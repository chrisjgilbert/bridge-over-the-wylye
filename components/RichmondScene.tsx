"use client";
import {memo,useEffect,useRef} from "react";
import {atmosphere} from "./Atmosphere";
import {PaintedTrain,paintedLength} from "./PaintedTrain";
import {skyLabel,type Landscape} from "../lib/landscape";
import type {Crossing} from "../lib/rail";
import {width,paintingHeight} from "../lib/motion";

// This canvas follows the coordinates of the Thames watercolour. The track
// runs behind the railings and above the middle of each reflection.
const W=1774,H=887;
const formation=(train?:Crossing)=>Math.min(12,Math.max(2,train?.coaches||5));
function lights(g:CanvasRenderingContext2D,x:number,y:number,r:number,bright:number){
  const glow=g.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,`rgba(255,242,180,${bright})`);
  glow.addColorStop(1,"rgba(255,177,57,0)");
  g.fillStyle=glow;g.fillRect(x-r,y-r,2*r,2*r);
}

type Props={next:(Crossing|undefined)[];view:Landscape};
export const RichmondScene=memo(function RichmondScene({next,view}:Props){
  const surface=useRef<HTMLCanvasElement>(null);
  const rail=useRef<HTMLDivElement>(null);
  const trains=useRef(next);
  const elapsed=useRef(0);
  const hiddenPass=useRef(-1);
  useEffect(()=>{trains.current=next},[next]);
  useEffect(()=>{
    const el=surface.current!, sets=rail.current!;
    const g=el.getContext("2d")!;
    const weather=atmosphere(g,false,true);
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    const dim=view.night||view.period==="evening";
    const stars=Array.from({length:60},(_,i)=>[295+i*319%1420,17+i*137%228]);
    let frame=0,previous=0,onscreen=true;

    function draw(now:number){
      const still=motion.matches;
      if(!still)frame=requestAnimationFrame(draw);
      if(previous && now-previous<30 && !still)return;
      if(previous&&!still)elapsed.current+=Math.min(.12,(now-previous)/1000);
      previous=now;
      const t=still?0:elapsed.current;
      g.setTransform(el.width/W,0,0,el.height/H,0,0);
      g.clearRect(0,0,W,H);
      if(view.night && view.sky==="clear"){
        stars.forEach(([x,y],i)=>lights(g,x,y,i%3+1.5,.6+.36*Math.sin(t*1.7+i)));
      }
      if(dim){
        for(const [x,y] of [[1431,492],[1456,496],[1500,500],[1548,494],[1362,515],[1415,557],[1680,552]]){
          lights(g,x,y,16,.56);
          g.fillStyle="#ffda94";g.fillRect(x-2.5,y-4,5,8);
        }
      }

      // A slow storybook crossing between trains. Yield both tracks to the
      // live board before a predicted crossing, including simultaneous ones.
      const clock=Date.now();
      const cycle=t+5.1;
      const pass=Math.floor(cycle/23),direction=pass%2;
      const decorative=sets.children[0] as HTMLElement;
      const phase=cycle%23;
      function drawTrain(car:HTMLElement,left:number,length:number,reverse:boolean,far:boolean){
        const visible=left<W && left+length>0;
        car.style.visibility=visible?"visible":"hidden";
        if(!visible)return;
        car.style.transform=`translate3d(${100*left/length}%,0,0)`;
        if(car.style.opacity==="0")return;
        const front=reverse?left+7:left+length-7;
        lights(g,front,far?326:340,dim?49:22,dim?.98:.72);
        lights(g,front,far?326:340,8,1);
        // Broken bands of window light on the moving water, keeping off
        // the bank, moored boats, rower and swans.
        g.globalAlpha=dim?.58:.27;
        for(let j=0;j<25;j++){
          const y=662+j*6.8;
          for(let k=0;k<11;k++){
            const x=left+((j*109+k*172)%length)+Math.sin(t*3+j+k)*7;
            if(x<445+(y-662)*2.65 || x>W || (x>1270&&x<1640&&y<765))continue;
            g.fillStyle=k%3===0?"#24658c":dim?"#ffcf71":"#fff9df";
            g.fillRect(x,y+Math.sin(t*3+k),14+12*Math.sin(2*t+j+2*k),1.7);
          }
        }
        g.globalAlpha=1;
      }
      // Reserve an entire excursion if a service will use the bridge
      // before it clears. Never resume a decorative train halfway across.
      if(!still && phase<14 && trains.current.some(tr=>tr && tr.at-clock < (14-phase)*1000+6900)){
        hiddenPass.current=pass;
      }
      decorative.style.opacity=still||hiddenPass.current!==pass?"1":"0";
      if(phase<14){
        decorative.classList.toggle("westbound",!!direction);
        const length=paintedLength(5);
        const travel=phase*(W+length)/14;
        drawTrain(decorative,direction?W-travel:travel-length,length,!!direction,false);
      }else decorative.style.visibility="hidden";
      trains.current.forEach((train,i)=>{
        const car=sets.children[i+1] as HTMLElement;
        if(still||!train){car.style.visibility="hidden";return}
        const length=paintedLength(formation(train));
        // Centre the train over the river at the estimate. Clear the last
        // carriage before the ticket advances, even on a twelve-car set.
        const centre=W/2+(i?-1:1)*(clock-train.at)*(length+W)/12400;
        drawTrain(car,centre-length/2,length,!!i,i===1);
      });

      // The thin handrail stays fixed in front of the trains.
      g.lineWidth=1.6;
      for(const colour of ["#43382da6","#ffefd496"]){
        g.beginPath();
        const dy=colour.startsWith("#4")?1:0;
        for(const y of [359,371]){g.moveTo(0,y+dy);g.lineTo(W,y+dy)}
        for(let x=5;x<W;x+=48){g.moveTo(x+dy,359);g.lineTo(x+dy,379)}
        g.strokeStyle=colour;g.stroke();
      }
      g.save();g.scale(W/width,H/paintingHeight);weather(view,t,still);g.restore();
    }
    function refresh(){
      cancelAnimationFrame(frame);
      previous=0;
      if(!document.hidden&&onscreen)frame=requestAnimationFrame(draw);
    }
    const size=new ResizeObserver(()=>{
      const ratio=Math.min(2,devicePixelRatio||1);
      el.width=el.offsetWidth*ratio;el.height=el.offsetHeight*ratio;
      refresh();
    });
    const visibility=new IntersectionObserver(([entry])=>{onscreen=entry.isIntersecting;refresh()});
    size.observe(el);visibility.observe(el);
    document.addEventListener("visibilitychange",refresh);
    motion.addEventListener("change",refresh);
    return ()=>{
      cancelAnimationFrame(frame);size.disconnect();visibility.disconnect();
      document.removeEventListener("visibilitychange",refresh);
      motion.removeEventListener("change",refresh);
    };
  },[view]);

  return <div className="scenery thames" data-sky={view.sky} data-period={view.period} data-season={view.season} data-night={view.night}
    role="img" aria-label={`Richmond Railway Bridge on ${view.sky==="cloud"?"an":"a"} ${skyLabel(view.sky,view.period).toLowerCase()} ${view.season} ${view.period}. A brown dog in a red scarf watches the trains above a rower and a family of swans on the Thames.`}>
    <div className="painting">
      <div className="valley"><img fetchPriority="high" src="/scenes/richmond.webp" alt=""/></div>
      <div className="haze"/>
      <div className="thames-track" ref={rail}>
        {[5,formation(next[0]),formation(next[1])].map((n,i)=>
          <div className="thames-set" key={i} style={{width:paintedLength(n)/W*100+"%"}}>
            <PaintedTrain scene count={n} reverse={i===2}/>
          </div>)}
      </div>
      <canvas ref={surface}/>
    </div>
  </div>;
});
