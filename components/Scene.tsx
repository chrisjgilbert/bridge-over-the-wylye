"use client";
import { memo, useEffect, useRef } from "react";
import { ChristmasTrain, Railcar } from "./Trains";
import type { Crossing } from "../lib/rail";

import { excursion, gear, passenger, speed, puffPeriod, railY } from "../lib/motion";
import { atmosphere } from "./Atmosphere";
import { illustration, type Landscape } from "../lib/landscape";

export const Scene=memo(function Scene({next,view}:{next:(Crossing|undefined)[];view:Landscape}){
  const picture=illustration(view);
  const art=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const steam=useRef<HTMLDivElement>(null);
  const modern=useRef<HTMLDivElement>(null);
  const state=useRef(next);
  const playhead=useRef(0);
  useEffect(()=>{state.current=next},[next]);
  useEffect(()=>{
    const painting=art.current!, el=canvas.current!, engine=steam.current!, railcars=modern.current!;
    const g=el.getContext("2d")!;
    const weather=atmosphere(g);
    const evening=picture==="frost"||picture==="snow";
    const brightSky=evening || (view.night&&view.sky==="clear");
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    let w=0,h=0,previous=performance.now(),time=playhead.current,frame=0;
    const rand=(a:number,b:number)=>a+Math.random()*(b-a);
    const stars=Array.from({length:32},()=>({x:rand(0,1983),y:rand(15,219),r:rand(2.4,7),phase:rand(0,6.28)}));
    function glow(x:number,y:number,r:number,a:number,colour="255,198,84"){
      const l=g.createRadialGradient(x,y,0,x,y,r);
      l.addColorStop(0,"rgba("+colour+","+a+")");l.addColorStop(1,"rgba("+colour+",0)");
      g.fillStyle=l;g.fillRect(x-r,y-r,r*2,r*2);
    }
    const piston=engine.querySelector(".piston")!;
    function headlight(x:number,y:number,sign:number,low:boolean){
      g.save();g.translate(x,y);g.scale(sign,1);
      const length=low?165:88;
      const beam=g.createLinearGradient(0,0,length,0);
      beam.addColorStop(0,low?"#ffeca4b0":"#fff2bd69");beam.addColorStop(1,"#ffeda600");
      g.fillStyle=beam;g.beginPath();g.moveTo(0,-3);
      g.lineTo(length,-18);g.lineTo(length,railY-y);g.lineTo(0,3);g.fill();
      glow(0,0,low?51:28,.75);glow(3,0,18,.9,"255,252,216");
      g.restore();
    }
    // The water is narrow beneath the second span. Break passing lights into
    // short strokes which follow the bend and disappear at the river banks.
    function riverLight(x:number,intensity:number){
      if(x<710||x>1200)return;
      for(let j=0;j<24;j++){
        const d=j/24, fx=x+d*86+Math.sin(j*9.4+time*2)*9;
        const edge=Math.min(1,(fx-779+d*54)/50,(958+300*d-fx)/65);
        if(edge<=0)continue;
        const half=4+5*d+3*Math.sin(j*1.86+time*4);
        g.fillStyle="rgba(255,219,126,"+(edge*(1-d)*intensity)+")";
        g.fillRect(fx-half,556+d*114,half*2,1.8);
      }
    }
    function sparkle(x:number,y:number,r:number,a:number){
      g.globalAlpha=a;
      glow(x,y,r*2.9,.42);
      g.fillStyle="#fff2be";
      g.beginPath();
      g.moveTo(x-r,y);g.quadraticCurveTo(x,y,x,y-r*1.44);
      g.quadraticCurveTo(x,y,x+r,y);g.quadraticCurveTo(x,y,x,y+r*1.44);
      g.quadraticCurveTo(x,y,x-r,y);g.fill();
      g.globalAlpha=1;
    }
    function draw(now:number){
      const dt=Math.max(0,Math.min(.07,(now-previous)/1000));previous=now;
      const still=motion.matches;
      if(!still){time+=dt;playhead.current=time;}
      if(!w||!h){frame=requestAnimationFrame(draw);return}
      g.clearRect(0,0,1983,793);
      if(brightSky)for(const {x,y,r,phase} of stars){
        const twinkle=(1+Math.sin(time*1.7+phase))/2;
        sparkle(x,y,r*(.5+twinkle*.7),.3+twinkle*.65);
      }
      // Short gold trails glide past the title a few times a minute.
      const shooting=(time+13)%19;
      if(brightSky&&shooting<1.8&&!still){
        const x=1820-shooting*250,y=30+95*shooting;
        g.globalAlpha=Math.sin(shooting/1.8*Math.PI);
        const tail=g.createLinearGradient(x,y,x+170,y-65);
        tail.addColorStop(0,"#ffefbd");tail.addColorStop(1,"#fff2ce00");
        g.fillStyle=tail;g.beginPath();g.moveTo(x,y-1);g.lineTo(x+170,y-65);g.lineTo(x,y+1.5);g.fill();
        sparkle(x,y,6,g.globalAlpha);
      }
      const lights=[[82,478],[121,478],[143,478],[1339,388],[1451,378],[1492,378]];
      lights.forEach(([x,y],i)=>glow(x,y,i<3?29:17,((evening || view.night) ? .5 : .18)+.09*Math.sin(2*time+i)));
      if(picture==="snow")for(let i=0;i<10;i++){
        sparkle(233+Math.sin(i*4.5)*i*3.4,436+i*8,i?3:8,.67+.3*Math.cos(time*3+i));
      }
      const scale=w*793/(1983*h);
      const lowLight=evening||view.night;
      const clock=Date.now();
      const passengerNear=!still && state.current.some(t=>t && Math.abs(t.at-clock)<7750);
      state.current.forEach((train,i)=>{
        const car=railcars.children.item(i) as HTMLElement;
        const seconds=train?(train.at-clock)/1000:Infinity;
        const run=passenger(seconds,i===1,train?.coaches);
        const visible=!!train && run.visible && !still;
        car.style.visibility=visible?"visible":"hidden";
        if(!visible)return;
        car.style.transform="translate3d("+(run.left*w/1983)+"px,0,0)";
        const lampY=railY-21*scale;
        headlight(run.front,lampY,run.sign,lowLight);
        glow(run.rear,lampY,14,.8,"250,74,34");
        riverLight(run.front,lowLight ? .64:.22);
      });
      // The steam excursion leaves the stage for an expected passenger service.
      const loco=excursion(still?0:time);
      const {tip,sign,travel}=loco;
      const engineX=tip-711*sign;
      const shown=travel<2880&&!passengerNear;
      engine.style.transform="translate3d("+(engineX*w/1983)+"px,0,0) scaleX("+sign+")";
      engine.style.opacity=shown?"1":"0";
      if(shown){
        const wheels=gear(travel);
        engine.style.setProperty("--axle",wheels.angle+"rad");
        engine.style.setProperty("--pilot",wheels.pilot+"rad");
        engine.style.setProperty("--crank-x",wheels.x+"px");
        engine.style.setProperty("--crank-y",wheels.y+"px");
        engine.style.setProperty("--reading",String(sign));
        const pinX=632+wheels.x, pinY=50+wheels.y;
        const end=pinX+Math.sqrt(49*49-(pinY-55)**2);
        piston.setAttribute("d","M"+pinX+" "+pinY+"L"+end+" 55H686");
        headlight(tip,railY-33*scale,sign,lowLight);
        glow(engineX+sign*9,railY-20*scale,13,.8,"250,74,34");
        riverLight(tip,lowLight ? .85:.32);
        for(let i=0;i<2;i++)riverLight(engineX+sign*(100+i*206),lowLight ? .36:.12);
        // Four exhaust beats per revolution. Reconstruct the recent trail from
        // distance rather than spawning a new particle for each screen frame.
        const elapsed=travel/speed;
        const step=Math.floor(elapsed/puffPeriod);
        for(let i=step;i>=Math.max(0,step-17);i--){
          const age=elapsed-i*puffPeriod, f=age/2.86;
          if(f>=1)continue;
          const x=tip-sign*(30+age*speed)+age*8;
          const y=railY-67*scale-80*Math.pow(f,.74)+3.6*Math.sin(i*3.27+age*3);
          const r=6+f*43+Math.sin(i*2.37)*3;
          const alpha=(1-f)**1.48;
          g.save();
          g.translate(x,y);
          g.scale(1.14,1/scale);
          glow(0,0,r*1.13,.72*alpha,"255,246,227");
          glow(-r*.39,-r*.32,r*.79,.48*alpha,"255,254,247");
          glow(r*.55,-r*.17,r*.7,.39*alpha,"245,246,248");
          g.restore();
        }
      }
      weather(view,time,still);
      if(!still)frame=requestAnimationFrame(draw);
    }
    function refresh(){
      cancelAnimationFrame(frame);
      if(!document.hidden)frame=requestAnimationFrame(draw);
    }
    const observer=new ResizeObserver(()=>{
      const px=Math.min(2,devicePixelRatio||1);
      w=painting.offsetWidth;h=painting.offsetHeight;el.width=w*px;el.height=h*px;
      g.setTransform(el.width/1983,0,0,el.height/793,0,0);refresh();
    });
    observer.observe(painting);
    document.addEventListener("visibilitychange",refresh);
    motion.addEventListener("change",refresh);
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener("visibilitychange",refresh);motion.removeEventListener("change",refresh)};
  },[picture,view]);
  return <div className="scenery" data-sky={view.sky} data-night={view.night} data-scene={picture} aria-hidden="true">
    <div className="painting" ref={art}>
      <img className="valley" fetchPriority="high" src={`/scenes/${picture}.webp`} alt="" />
      <div className="haze"/>
      <div className="steam" ref={steam}><ChristmasTrain/></div>
      <div className="sets" ref={modern}>{next.map((t,i)=><div key={i} className="crossing" style={{width:(Math.max(2,Math.min(6,t?.coaches||2))*13)+"%"}}><Railcar reverse={!!i} count={t?.coaches} trainClass={t?.trainClass} green={t?.operator==="GWR"}/></div>)}</div>
      <canvas ref={canvas}/>
    </div>
  </div>
});
