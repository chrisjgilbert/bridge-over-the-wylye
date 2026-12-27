import type {Landscape} from "../lib/landscape";

// The illustrations share a 1983 x 793 drawing space. Keep effects in that space,
// so small wind-driven details and ripples stay attached to the river on resize.
export function atmosphere(g:CanvasRenderingContext2D){
  const cycle=(x:number,m:number)=>((x%m)+m)%m;
  const tau=Math.PI*2;
  const drops=Array.from({length:430},()=>({
    x:Math.random()*1983,y:Math.random()*793,r:.55+Math.random()*2.45,
    phase:Math.random()*tau
  }));
  const ripples=Array.from({length:82},()=>{
    const d=Math.random();
    return {x:955+d*320+(Math.random()-.5)*(100+d*365),y:590+d*168,p:Math.random()*tau};
  });

  function drift(view:Landscape,time:number){
    const petal=view.season==="spring";
    for(let i=0;i<(petal?42:22);i++){
      const f=drops[i], sway=Math.sin(f.phase+time*1.4);
      const y=cycle(f.y+time*(32+f.r*9),835)-20;
      const x=cycle(f.x+time*(14+f.r*8)+sway*29,2020)-18;
      if(y<195 && x>450 && x<1530)continue;
      g.save();
      g.translate(x,y);
      g.rotate(f.phase+sway*1.6+time*.45);
      g.scale(1.5+f.r*1.45,.5+f.r*Math.abs(Math.cos(time*1.7+f.phase)));
      g.globalAlpha=.86;
      g.fillStyle=petal?(i%2?"#fff7ee":"#ffbfcc"):["#ae4920","#e28c22","#f6b236"][i%3];
      g.beginPath();
      g.moveTo(-1.45,0);g.bezierCurveTo(-.32,-1.42,1.7,-.9,1.18,0);
      g.bezierCurveTo(1,.94,-.5,1.22,-1.45,0);g.fill();
      g.restore();
    }
  }
  function rain(time:number,strong:boolean){
    g.lineCap="round";
    for(let i=0;i<(strong?430:245);i++){
      const {x,y,r}=drops[i];
      const distance=time*(380+160*r);
      const slope=strong?.32:.15;
      const left=cycle(x-slope*distance,1983);
      const top=cycle(y+distance,811)-18;
      const length=r*(strong?7:5);
      g.strokeStyle="rgba(219,240,255,"+(.12+.083*r)+")";
      g.lineWidth=r*.48;
      g.beginPath();g.moveTo(left,top);g.lineTo(left-slope*length,top+length);g.stroke();
    }
    for(const {x,y,p} of ripples.slice(0,26)){
      const age=cycle(time*.86+p,1);
      g.lineWidth=1.35*(1-age);
      g.strokeStyle="rgba(237,248,255,"+.7*(1-age)+")";
      g.beginPath();g.ellipse(x,y,1+age*22,.35+age*5,0,0,tau);g.stroke();
    }
  }
  function mist(time:number){
    for(let i=0;i<7;i++){
      g.save();
      g.translate(i*355+Math.sin(time*.12+i)*115,365+Math.cos(i*3+time*.14)*75);
      g.scale(1,.3);
      const bank=g.createRadialGradient(0,0,0,0,0,430);
      bank.addColorStop(0,"rgba(237,244,245,.42)");
      bank.addColorStop(1,"rgba(245,250,255,0)");
      g.fillStyle=bank;g.fillRect(-430,-430,860,860);
      g.restore();
    }
  }
  return (view:Landscape,time:number,still:boolean)=>{
    const {season,sky}=view;
    g.save();
    for(const {x,y,p} of ripples){
      const v=Math.sin(time*1.5+p);
      g.fillStyle="rgba(255,245,199,"+(.22+.19*v)+")";
      g.fillRect(x+v*15,y,10+7*v,1.7);
    }
    if(sky==="mist")mist(time);
    if(sky==="rain"||sky==="storm")rain(time,sky==="storm");
    if(sky==="snow"){
      for(const {x,y,r,phase} of drops){
        const px=cycle(x+time*r*4+11*Math.sin(time*.76+phase),1983);
        const py=cycle(y+time*(10+r*13),793);
        g.fillStyle="rgba(248,252,255,"+(.16+.16*r)+")";
        g.beginPath();g.arc(px,py,r,0,tau);g.fill();
      }
    }
    if((sky==="clear"||sky==="cloud")&&!still){
      if(season==="spring"||season==="autumn")drift(view,time);
      if(season==="summer"){
        for(const {x,y,r,phase} of drops.slice(0,34)){
          const px=x+Math.cos(time*.67+phase)*32, py=526+y*.29+Math.sin(time*1.83+phase)*12;
          g.fillStyle="rgba(255,242,147,"+(.55+.39*Math.cos(phase+time*2))+")";
          g.beginPath();g.arc(px,py,r,0,tau);g.fill();
        }
      }
    }
    g.restore();
  };
}
