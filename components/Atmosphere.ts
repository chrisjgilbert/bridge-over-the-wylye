import {stream} from "../lib/motion";
import type {Landscape} from "../lib/landscape";

// The illustrations share a 1983 x 793 drawing space. Keep effects in that space,
// so small wind-driven details and ripples stay attached to the river on resize.
export function atmosphere(g:CanvasRenderingContext2D, ducks=false, thames=false){
  const cycle=(x:number,m:number)=>((x%m)+m)%m;
  const tau=Math.PI*2;
  const drops=Array.from({length:430},()=>({
    x:Math.random()*1983,y:Math.random()*793,r:.55+Math.random()*2.45,
    phase:Math.random()*tau
  }));
  const ripples=Array.from({length:82},()=>{
    if(thames){
      const x=505+Math.random()*1470;
      // Exclude the dog, the boat, the swan and the near bank.
      const top=x>1420&&x<1820?673:555;
      const bottom=x<940?555+(x-505)*.5:793;
      return {x,y:top+Math.random()*(bottom-top),p:Math.random()*tau};
    }
    const water=stream(Math.random());
    return {x:water.x+(Math.random()-.5)*1.48*water.half,y:water.y,p:Math.random()*tau};
  });

  // Keep the reflected light and splashes off the family of ducks in spring.
  function besideDucks(x:number,y:number){
    return ducks && x>430 && x<639 && y>608 && y<683;
  }
  // Small distant silhouettes. The wrist leads the wingtip on each downstroke,
  // with short glides and offsets between the birds.
  function flock(time:number,night:boolean){
    const pass=cycle(time+23,37);
    if(pass>16)return;
    const returning=Math.floor((time+23)/37)%2===1;
    const angle=returning?-1:1;
    const colour=night?"#101c33":"#283749";
    for(let i=0;i<5;i++){
      const behind=i*42+(i%2)*26;
      const offset=pass*155-55-behind;
      if(offset< -30||offset>2013)continue;
      const x=returning?1983-offset:offset;
      const y=290-42*Math.sin(offset*.00175)+Math.cos(pass*.9+i)*9+Math.sin(i*4)*i*8;
      const phase=pass*16+i*2.32;
      const beat=Math.max(0,Math.min(1,1.1+Math.sin(pass*2.3-i*.56)*1.85));
      const wrist=beat*Math.sin(phase)*6-4;
      const tip=beat*Math.sin(phase-.94)*11-2;
      const size=(.96-i*.085)*(.94+.06*Math.cos(pass*.7));
      g.save();
      g.translate(x,y+1.4*Math.sin(phase)*beat);g.scale(angle*size,size);
      g.rotate(.07*Math.sin(pass*2.3+i)+.06*beat*Math.sin(phase-.67));
      g.globalAlpha=(.87-i*.065)*Math.min(1,Math.max(0,(Math.min(x,1983-x)-350)/185));
      for(const side of [-1,1]){
        g.fillStyle=side===1?colour:"#435266";
        const u=side*5;
        g.beginPath();g.moveTo(4,.4);
        g.quadraticCurveTo(u+4,wrist-3,u*2.7-3,tip);
        g.quadraticCurveTo(u,wrist+1,-3,1.4);g.closePath();g.fill();
      }
      g.fillStyle=colour;
      g.beginPath();g.moveTo(-10,2);g.lineTo(-5,.2);
      g.bezierCurveTo(-2,-2,1,-1,4,-2);g.quadraticCurveTo(7,-3,8,-1);
      g.lineTo(11,0);g.lineTo(7,.4);
      g.quadraticCurveTo(1,4,-5,1.5);g.lineTo(-9,4);g.fill();
      g.restore();
    }
  }
  // Hand-drawn rushes on the lower banks, bending from a fixed root.
  function rushes(view:Landscape,time:number){
    const green=view.season==="spring"||view.season==="summer";
    const wind=view.sky==="storm"?2.4:1;
    for(const [baseX,baseY,sign] of [[551,804,-1],[859,812,1],[747,816,-1]]){
      for(let i=0;i<13;i++){
        const root=baseX+i*4;
        const length=45+33*Math.sin(i*3.6+root*.17);
        const x=root+sign*(21+21*Math.sin(i*1.83))+wind*length*.1*Math.sin(time*1.8+root*.016);
        const y=baseY-length;
        g.fillStyle=green?(i%2?"#455b398f":"#a9b758bb"):(i%2?"#79583fc4":"#e7b873bb");
        g.beginPath();g.moveTo(root,baseY);
        g.quadraticCurveTo(root-3,y+24,x,y);
        g.quadraticCurveTo(root+4,y+30,root+5,baseY);g.fill();
        if(i%4===0){
          g.strokeStyle=view.sky==="snow"?"#fafaff":"#eec88b";
          g.lineWidth=1.5;
          g.beginPath();g.moveTo(x,y);g.lineTo(x+sign*5,y-9);g.stroke();
          g.fillStyle=green?"#674b2f":"#ac704b";
          g.beginPath();g.ellipse(x+sign*6,y-10,2.6,9,sign*.54,0,tau);g.fill();
        }
      }
    }
  }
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
      if(besideDucks(x,y))continue;
      const age=cycle(time*.86+p,1);
      g.lineWidth=1.35*(1-age);
      g.strokeStyle="rgba(237,248,255,"+.7*(1-age)+")";
      g.beginPath();g.ellipse(x,y,1+age*22,.35+age*5,0,0,tau);g.stroke();
    }
  }
  // A brimstone pauses among the bluebells, then flutters along the near bank.
  function brimstone(time:number){
    const phase=tau*cycle(time,19)/19;
    const lift=(1-Math.cos(phase))*.5;
    const x=830+134*Math.sin(phase)+24*lift*Math.sin(phase*6);
    const y=674-lift*(114+28*Math.sin(phase*4)+7*Math.cos(phase*19));
    const spread=.12+(.33+lift*.4)*(.5+.5*Math.cos(phase*79));
    g.save();
    g.translate(x,y);g.rotate(.36*Math.cos(phase)+.25*Math.sin(phase*3));
    for(const side of [-1,1]){
      g.save();
      g.scale(side*spread,1);
      g.beginPath();g.moveTo(0,2);g.quadraticCurveTo(3,-9,22,-13);
      g.quadraticCurveTo(17,-4,18,1);g.lineTo(13,3);
      g.quadraticCurveTo(17,9,10,14);g.quadraticCurveTo(2,13,0,2);
      g.fillStyle=side===1?"#ffea64":"#fff6ac";g.fill();
      g.lineWidth=.95;g.strokeStyle="#746330";g.stroke();
      g.fillStyle="#c47028";g.beginPath();g.arc(11,-3,1.45,0,tau);g.fill();
      g.restore();
    }
    g.lineWidth=2;g.strokeStyle="#554028";
    g.beginPath();g.moveTo(0,-5);g.lineTo(0,8);g.stroke();
    g.restore();
  }
  // Raindrops collect at the lower girder, then fall into the same channel
  // used by the headlamp and river ripples.
  function drips(time:number){
    for(const [depth,offset] of [[.18,0],[.40,.47],[.57,.82]]){
      const {x,y}=stream(depth);
      if(besideDucks(x,y))continue;
      const age=cycle(time+offset,2.7);
      const t=Math.min(1,age/.49);
      const height=485+(y-485)*t*t;
      if(t<1){
        g.fillStyle="#e6f6fcda";
        g.beginPath();g.ellipse(x,height,1.6,2+3*t,0,0,tau);g.fill();
      }else{
        const ring=(age-.49)/1.6;
        if(ring>=1)continue;
        g.strokeStyle="rgba(240,250,255,"+(.85*(1-ring))+")";
        g.lineWidth=1.7-ring;
        g.beginPath();g.ellipse(x,y,2+ring*34,1+ring*6,0,0,tau);g.stroke();
      }
    }
  }
  function mist(time:number,night:boolean){
    for(let i=0;i<7;i++){
      g.save();
      g.translate(i*355+Math.sin(time*.12+i)*115,365+Math.cos(i*3+time*.14)*75);
      g.scale(1,.3);
      const bank=g.createRadialGradient(0,0,0,0,0,430);
      bank.addColorStop(0,night?"rgba(165,196,232,.26)":"rgba(237,244,245,.42)");
      bank.addColorStop(1,"rgba(245,250,255,0)");
      g.fillStyle=bank;g.fillRect(-430,-430,860,860);
      g.restore();
    }
  }
  return (view:Landscape,time:number,still:boolean)=>{
    const {season,sky}=view;
    g.save();
    for(const {x,y,p} of ripples){
      if(besideDucks(x,y))continue;
      const v=Math.sin(time*1.5+p);
      g.fillStyle="rgba(255,245,199,"+(.22+.19*v)+")";
      g.fillRect(x+v*5-4,y,8+5*v,1.6);
    }
    if(!still && !view.night && sky!=="storm" && sky!=="rain" && sky!=="mist") flock(time,view.night);
    if(!thames && sky!=="snow")rushes(view,time);
    if(sky==="mist")mist(time,view.night);
    if(sky==="rain"||sky==="storm"){
      rain(time,sky==="storm");
      if(!thames && !still)drips(time);
    }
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
      if(!thames && !view.night && view.period!=="evening" && sky==="clear" && (season==="spring"||season==="summer"))brimstone(time);
      if(season==="summer" && (view.night||view.period==="evening")){
        for(const {x,y,r,phase} of drops.slice(0,34)){
          const px=x+Math.cos(time*.67+phase)*32, py=526+y*.29+Math.sin(time*1.83+phase)*12;
          const pulse=.5+.49*Math.cos(phase+time*2);
          const light=g.createRadialGradient(px,py,0,px,py,r*5);
          light.addColorStop(0,"rgba(255,226,86,"+(.7*pulse)+")");
          light.addColorStop(1,"rgba(255,226,86,0)");
          g.fillStyle=light;g.fillRect(px-r*5,py-r*5,r*10,r*10);
          g.fillStyle="rgba(255,242,147,"+pulse+")";
          g.beginPath();g.arc(px,py,r,0,tau);g.fill();
        }
      }
    }
    g.restore();
  };
}
