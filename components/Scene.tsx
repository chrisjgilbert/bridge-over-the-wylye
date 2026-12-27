"use client";
import { memo, useEffect, useRef } from "react";
import { ChristmasTrain, Railcar } from "./Trains";
import type { Crossing } from "../lib/rail";

// All dimensions in the painting use the original artist's coordinate system.
// The top of the girders is at y=409 in the 1983 x 793 plate.
export const Scene=memo(function Scene({next}:{next:(Crossing|undefined)[]}){
  const art=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const steam=useRef<HTMLDivElement>(null);
  const modern=useRef<HTMLDivElement>(null);
  const state=useRef(next);
  useEffect(()=>{state.current=next},[next]);
  useEffect(()=>{
    const painting=art.current!, el=canvas.current!, engine=steam.current!, railcars=modern.current!;
    const g=el.getContext("2d")!;
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    let w=0,h=0,previous=performance.now(),time=0,frame=0;
    let steamPuffs:{x:number;y:number;age:number;life:number;radius:number}[]=[];
    let lastPuff=-1;
    const floors=(v:number)=>Math.max(0,Math.min(1,v));
    const rand=(a:number,b:number)=>a+Math.random()*(b-a);
    const flakes=Array.from({length:390},()=>({x:rand(0,1983),y:rand(0,793),r:rand(.65,3.1),s:rand(.7,1.2)}));
    const stars=Array.from({length:32},()=>({x:rand(0,1983),y:rand(15,219),r:rand(2.4,7),phase:rand(0,6.28)}));
    const water=Array.from({length:100},()=>({x:rand(-1,1),y:rand(0,1),p:rand(0,6.28)}));
    function glow(x:number,y:number,r:number,a:number,colour="255,198,84"){
      const l=g.createRadialGradient(x,y,0,x,y,r);
      l.addColorStop(0,"rgba("+colour+","+a+")");l.addColorStop(1,"rgba("+colour+",0)");
      g.fillStyle=l;g.fillRect(x-r,y-r,r*2,r*2);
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
      if(!still)time+=dt;
      if(!w||!h){frame=requestAnimationFrame(draw);return}
      g.clearRect(0,0,1983,793);
      for(const {x,y,r,phase} of stars){
        const twinkle=(1+Math.sin(time*1.7+phase))/2;
        sparkle(x,y,r*(.5+twinkle*.7),.3+twinkle*.65);
      }
      // Short gold trails glide past the title a few times a minute.
      const shooting=(time+13)%19;
      if(shooting<1.8&&!still){
        const x=1820-shooting*250,y=30+95*shooting;
        g.globalAlpha=Math.sin(shooting/1.8*Math.PI);
        const tail=g.createLinearGradient(x,y,x+170,y-65);
        tail.addColorStop(0,"#ffefbd");tail.addColorStop(1,"#fff2ce00");
        g.fillStyle=tail;g.beginPath();g.moveTo(x,y-1);g.lineTo(x+170,y-65);g.lineTo(x,y+1.5);g.fill();
        sparkle(x,y,6,g.globalAlpha);
      }
      for(const {x,y,p} of water){
        const v=Math.sin(time*1.6+p);
        g.fillStyle="rgba(255,218,151,"+(.17+.16*v)+")";
        g.fillRect(775+230*y+x*(75+170*y)+v*12,607+164*y,12+7*v,1.7);
      }
      const lights=[[82,574],[168,607],[222,574],[1789,533],[1856,516],[1921,518],[1892,571]];
      lights.forEach(([x,y],i)=>glow(x,y,32,.38+.14*Math.sin(2*time+i)));
      for(let i=0;i<11;i++){
        const y=558+i*8.8, x=302+Math.sin(i*4.5)*i*3.5;
        sparkle(x,y,i?3.2:8,.64+.32*Math.cos(time*3+i));
      }
      // Visible passenger sets are tied to estimated crossings. The festive
      // miniature steam train is a decorative interlude between services.
      let passengerNear=false;
      state.current.forEach((train,i)=>{
        const secs=train?(train.at-Date.now())/1000:Infinity;
        const car=railcars.children.item(i) as HTMLElement;
        const pos=.5-secs/14;
        const visible=!still&&pos>-.22&&pos<1.22;
        if(visible){
          const len=car.offsetWidth;
          const x=(i===0?pos:1-pos)*w-len/2;
          car.style.transform="translate3d("+x+"px,0,0)";
        }
        car.style.visibility=visible?"visible":"hidden";
        if(secs<13 && secs>-11)passengerNear=true;
      });
      const ride=still?0:((time+8.3)%32)-8.3;
      const tip=1130+ride*133;
      const shown=tip<2820&&!passengerNear;
      engine.style.transform="translate3d("+((tip-711)*w/1983)+"px,0,0)";
      engine.style.opacity=shown?"1":"0";
      if(shown){
        // Headlamp and a pool of steam drifting away from the chimney.
        glow(tip,377,50,.75);glow(tip+6,377,20,.95,"255,244,189");
        const beam=g.createLinearGradient(tip,0,tip+143,0);
        beam.addColorStop(0,"#ffedacaf");beam.addColorStop(1,"#ffe4a100");
        g.fillStyle=beam;g.beginPath();g.moveTo(tip,373);g.lineTo(tip+151,354);g.lineTo(tip+146,407);g.lineTo(tip,381);g.fill();
        if(lastPuff<0||time-lastPuff>.108){
          const begin=lastPuff<0?22:0;
          for(let i=begin;i>=0;i--){
            steamPuffs.push({x:tip-30-i*15.5,y:339+rand(-4,4),age:i*.107,life:rand(1.9,2.8),radius:rand(19,33)});
          }
          lastPuff=time;
        }
      }
      steamPuffs=steamPuffs.filter(p=>p.age<p.life);
      for(const p of steamPuffs){
        p.age+=dt;p.x-=dt*14;
        const fraction=p.age/p.life;
        const y=p.y-70*Math.pow(fraction,.69)+5*Math.sin(1.7*p.age+p.x*.04);
        const radius=p.radius*(.35+fraction*1.6);
        const alpha=floors(.83*(1-fraction));
        const mist=g.createRadialGradient(p.x,y,0,p.x,y,radius);
        mist.addColorStop(0,`rgba(255,244,232,${alpha})`);
        mist.addColorStop(.68,`rgba(244,234,227,${alpha*.75})`);
        mist.addColorStop(1,"rgba(244,234,230,0)");
        g.fillStyle=mist;g.fillRect(p.x-radius,y-radius,radius*2,radius*2);
      }
      if(!still){
        for(const f of flakes){
          f.x=(f.x+1983+dt*(f.r*5+8*Math.sin(time*.68+f.y*.01)))%1983;
          f.y=(f.y+dt*(9+f.r*13)*f.s)%793;
          g.fillStyle="rgba(248,252,255,"+(.11+.16*f.r)+")";
          g.beginPath();g.arc(f.x,f.y,f.r*.83,0,Math.PI*2);g.fill();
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
      g.setTransform(el.width/1983,0,0,el.height/793,0,0);refresh();
    });
    observer.observe(painting);
    document.addEventListener("visibilitychange",refresh);
    motion.addEventListener("change",refresh);
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener("visibilitychange",refresh);motion.removeEventListener("change",refresh)};
  },[]);
  return <div className="scenery" aria-hidden="true">
    <div className="painting" ref={art}>
      <img className="valley" fetchPriority="high" src="/valley.png" alt="" />
      <div className="steam" ref={steam}><ChristmasTrain/></div>
      <div className="sets" ref={modern}>{next.map((t,i)=><div key={i} className="crossing" style={{width:(Math.max(2,Math.min(6,t?.coaches||2))*13)+"%"}}><Railcar reverse={!!i} count={t?.coaches} trainClass={t?.trainClass} green={t?.operator==="GWR"}/></div>)}</div>
      <canvas ref={canvas}/>
    </div>
  </div>
});
