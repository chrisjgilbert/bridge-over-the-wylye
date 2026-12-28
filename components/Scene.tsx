"use client";
import { memo, useEffect, useRef, useState } from "react";
import { ChristmasTrain, GoodsTrain, Railcar } from "./Trains";
import type { Crossing } from "../lib/rail";

import {listen,wildlife} from "./Wildlife";
import { attention, excursion, gear, passenger, speed, puffPeriod, railY, stream, engineScale, engineLength, span, width, paintingHeight } from "../lib/motion";
import { atmosphere } from "./Atmosphere";
import { illustration, skyLabel, walkDetails, type Landscape } from "../lib/landscape";
import { OnThePath } from "./OnThePath";

// Wait for the next watercolour to decode before exchanging pictures. The
// track and its animation clock remain mounted during every scene change.
const sceneUrl=(view:Landscape)=>`/scenes/${illustration(view)}.webp?v=woodland`;
function Painting({view}:{view:Landscape}){
  const [display,setDisplay]=useState(view);
  const src=sceneUrl(view);
  useEffect(()=>{
    if(sceneUrl(display)===src)return;
    let current=true;
    const nextImage=new Image();
    nextImage.src=src;
    nextImage.decode().then(()=>{if(current)setDisplay(view)}).catch(()=>{
      if(current && nextImage.naturalWidth)setDisplay(view);
    });
    return ()=>{current=false};
  },[src,display,view]);
  return <div className="valley">
    <img fetchPriority="high" src={sceneUrl(display)} alt=""/>
    <canvas width="320" height="180" className="listening" aria-hidden="true"/>
    <OnThePath view={src===sceneUrl(display)?view:display}/>
  </div>;
}

export const Scene=memo(function Scene({next,view}:{next:(Crossing|undefined)[];view:Landscape}){
  const picture=illustration(view);
  const festive=view.christmasEve || (view.preview && picture==="snow");
  const {accessory,name}=walkDetails(view);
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
    const companion=painting.querySelector<HTMLCanvasElement>(".listening")!.getContext("2d")!;
    const background=painting.querySelector<HTMLImageElement>(".valley>img")!;
    let listening=false;
    const ducks=picture==="spring-wet";
    const weather=atmosphere(g,ducks);
    const evening=view.period==="evening";
    const brightSky=view.night && (view.sky==="clear" || picture==="snow");
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    let w=0,h=0,previous=performance.now(),time=playhead.current,frame=0;
    const rand=(a:number,b:number)=>a+Math.random()*(b-a);
    const stars=Array.from({length:32},()=>({x:rand(520,1450),y:rand(40,230),r:rand(1.5,4.3),phase:rand(0,6.28)}));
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
    // Keep the light broken up and confined to the narrow left-hand channel.
    function riverLight(x:number,intensity:number){
      if(x<290||x>780)return;
      for(let j=0;j<34;j++){
        const d=j/34, bank=stream(d);
        const fx=x-38*d+Math.sin(j*9.4+time*2)*8;
        const edge=Math.min(1,(bank.half-Math.abs(fx-bank.x))/20);
        if(edge<=0 || (ducks && bank.y>608 && bank.y<683))continue;
        const half=5+5*d+3*Math.sin(j*1.86+time*4);
        g.fillStyle="rgba(255,221,138,"+(edge*(1-d*.5)*intensity)+")";
        g.fillRect(fx-half,bank.y,half*2,1.8);
      }
    }
    // Track each reflected bank of windows separately as the coach
    // moves over the water. The painted channel stays fixed on resize.
    function windows(start:number,step:number,count:number,light:boolean){
      for(let i=0;i<count;i++){
        const x=start+i*step;
        if(x<200||x>940)continue;
        for(let j=-2;j<=2;j++)riverLight(x+step*j*.16,light?.56:.105);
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
      g.clearRect(0,0,width,paintingHeight);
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
      const lights=[[1387,523],[624,553]];
      if(view.period==="morning" && view.sky!=="storm" && view.sky!=="rain"){
        // Two thin wisps of water vapour below the left span.
        for(let i=0;i<2;i++){
          g.save();
          g.translate(586+Math.sin(.4*time+i*4)*36,573+i*39+4*Math.cos(.6*time+i));
          g.scale(1,.18);
          glow(0,0,153,.31,"255,246,227");
          g.restore();
        }
      }
      if(view.night){
        glow(1380,525,125,.20,"255,201,117");
        riverLight(592,.32);
      }
      lights.forEach(([x,y],i)=>glow(x,y,i?27:52,(view.night ? .22 : evening ? .34 : .12)+.045*Math.sin(2*time+i)));
      if(picture==="snow" || (picture==="snow-day" && evening)){
        const bulbs=[[65,296],[100,260],[117,229],[176,177],[186,174],[151,209],[1731,176],[1786,218],[1859,290],[1900,346]];
        bulbs.forEach(([x,y],i)=>sparkle(x,y,4+Math.cos(time*1.7+i),.64+.32*Math.cos(time*2+i)));
      }
      const scale=w*paintingHeight/(width*h);
      const lowLight=evening||view.night||view.sky==="storm"||view.sky==="mist";
      const clock=Date.now();
      // Clip lamps and exhaust at the same two ivy-covered trunks as the trains.
      g.save();
      g.beginPath();g.moveTo(266,0);g.lineTo(1696,0);g.lineTo(1840,326);
      g.lineTo(1870,393);g.lineTo(1870,793);g.lineTo(111,793);
      g.lineTo(111,393);g.lineTo(138,326);g.closePath();g.clip();
      const passengerNear=!still && state.current.some(t=>t && Math.abs(t.at-clock)<(t.cargo?13000:7750));
      let excitement=0;
      state.current.forEach((train,i)=>{
        const car=railcars.children.item(i) as HTMLElement;
        const seconds=train?(train.at-clock)/1000:Infinity;
        const run=passenger(seconds,i===1,train?.coaches,!!train?.cargo);
        if(train && !still)excitement=Math.max(excitement,attention(run.front,run.sign));
        const visible=!!train && run.visible && !still;
        car.style.visibility=visible?"visible":"hidden";
        if(!visible)return;
        car.style.transform="translate3d("+(run.left*w/width)+"px,0,0)";
        const lampY=railY-29*scale;
        headlight(run.front,lampY,run.sign,lowLight);
        glow(run.rear,lampY,14,.8,"250,74,34");
        riverLight(run.front,lowLight ? .64:.22);
        if(train && !train.cargo){
          const step=width*.18;
          windows(run.left+step/2,step,Math.min(6,Math.max(2,train.coaches||2)),lowLight);
        }
      });
      // The steam excursion leaves the stage for an expected passenger service.
      const loco=excursion(still?0:time);
      const {tip,sign,travel}=loco;
      const engineX=tip-711*sign*engineScale;
      const shown=loco.onStage&&!passengerNear;
      // A little brass glint in the scarf as the engine passes the dog.
      const passing=Math.abs(tip-1118);
      if(shown && !still && passing<70){
        const shine=1-passing/70;
        sparkle(1122,660,11*shine,shine);
      }
      engine.style.transform="translate3d("+(engineX*w/width)+"px,0,0) scaleX("+sign+")";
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
        headlight(tip,railY-33*scale*engineScale,sign,lowLight);
        glow(engineX+sign*9*engineScale,railY-20*scale*engineScale,13,.8,"250,74,34");
        riverLight(tip,lowLight ? .85:.32);
        windows(engineX+sign*100*engineScale,sign*206*engineScale,2,lowLight);
        if(!still)excitement=Math.max(excitement,attention(tip,sign));
        // Four exhaust beats per revolution. Reconstruct the recent trail from
        // distance rather than spawning a new particle for each screen frame.
        const elapsed=travel/speed;
        const step=Math.floor(elapsed/puffPeriod);
        for(let i=step;i>=Math.max(0,step-17);i--){
          const age=elapsed-i*puffPeriod, f=age/2.86;
          if(f>=1)continue;
          const x=tip-sign*(30*engineScale+age*speed)+age*8;
          const y=railY-67*scale*engineScale-80*Math.pow(f,.74)+3.6*Math.sin(i*3.27+age*3);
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
      g.restore();
      if(excitement || listening)listen(companion,background,time,excitement,view.night);
      listening=excitement>0;
      weather(view,time,still);
      if(!still)wildlife(g,view,time,ducks);
      if(festive){
        for(let i=0;i<14;i++){
          const x=750+i*40;
          const phase=time*2+i*1.4;
          sparkle(x,railY+21+Math.abs(Math.sin(i*Math.PI/4))*19,4+Math.sin(phase),.74+.24*Math.cos(phase));
        }
      }
      if(!still)frame=requestAnimationFrame(draw);
    }
    function refresh(){
      cancelAnimationFrame(frame);
      if(!document.hidden)frame=requestAnimationFrame(draw);
    }
    const observer=new ResizeObserver(()=>{
      const px=Math.min(2,devicePixelRatio||1);
      w=painting.offsetWidth;h=painting.offsetHeight;el.width=w*px;el.height=h*px;
      g.setTransform(el.width/width,0,0,el.height/paintingHeight,0,0);refresh();
    });
    observer.observe(painting);
    document.addEventListener("visibilitychange",refresh);
    motion.addEventListener("change",refresh);
    return ()=>{companion.clearRect(0,0,320,180);cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener("visibilitychange",refresh);motion.removeEventListener("change",refresh)};
  },[picture,view,festive]);
  return <div className="scenery" data-sky={view.sky} data-night={view.night} data-period={view.period} data-scene={picture} role="img" aria-label={`The green railway bridge on ${view.sky==="cloud"?"an":"a"} ${skyLabel(view.sky,view.period).toLowerCase()} ${view.season} ${view.period}. The Wylye flows through the woods on the left. A shaggy brown dog in a ${accessory} looks back from the path beside a ${name}.`}>
    <div className="painting" ref={art}>
      <Painting view={view}/>
      <div className="haze"/>
      <div className="track" style={{height:(railY/paintingHeight*100)+"%"}}>
        <div className="steam" style={{width:engineLength/width*100+"%"}} ref={steam}><ChristmasTrain parcels={festive}/></div>
        <div className="sets" ref={modern}>{next.map((t,i)=><div key={i} className="crossing" style={{width:(span(t?.coaches,!!t?.cargo)*100)+"%"}}>{t?.cargo?<GoodsTrain reverse={!!i} stone={t.cargo==="stone"} engineering={t.cargo==="engineering"} containers={t.operator==="Container train"} long/>:<Railcar swr={t?.operator==="South Western Railway"||t?.operator==="SW"} reverse={!!i} count={t?.coaches} trainClass={t?.trainClass} green={t?.operator==="GWR"}/>}</div>)}</div>
      </div>
      <canvas ref={canvas}/>
    </div>
  </div>
});
