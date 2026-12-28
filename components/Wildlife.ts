import {wag} from "../lib/motion";
import type {Landscape} from "../lib/landscape";

const tau=Math.PI*2;
type Ink=CanvasRenderingContext2D;
function oval(g:Ink,x:number,y:number,w:number,h:number,fill:string,angle=0){
  g.fillStyle=fill;
  g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);g.fill();
}
function stroke(g:Ink,d:string,colour:string,w:number){
  g.lineWidth=w;g.strokeStyle=colour;g.stroke(new Path2D(d));
}

// The transparent canvas sits inside the same light and weather layers as
// the path. Reveal the path behind the resting tuft, then draw jointed fur.
export function listen(g:Ink,img:HTMLImageElement,time:number,energy:number,night:boolean){
  g.clearRect(0,0,320,180);
  if(energy<=0 || !img.naturalWidth)return;
  g.save();
  g.translate(-1040,-540);
  g.globalAlpha=Math.min(1,energy*6);
  g.lineCap="round";
  g.save();
  g.clip(new Path2D("M1260 630Q1274 632 1283 656L1298 669Q1318 676 1316 694Q1301 703 1284 693L1265 672Q1269 649 1260 630"));
  g.drawImage(img,1330,627,66,80,1255,627,66,80);
  g.restore();
  const joints=wag(time,energy);
  const fur=night?["#1c1721","#2c1c20","#452f31","#74504a","#99715e"]:
    ["#362021","#53342a","#804b30","#ab7650","#e3b887"];
  for(let i=0;i<3;i++){
    const a=joints[i],b=joints[i+1];
    const angle=Math.atan2(b.y-a.y,b.x-a.x);
    const len=Math.hypot(b.y-a.y,b.x-a.x);
    g.save();g.translate(a.x,a.y);g.rotate(angle);
    oval(g,len*.5,0,len*.5+6,i===2?9:8,fur[1]);
    for(let k=0;k<21;k++){
      const y=(k-10)*.8;
      const curl=Math.sin(k*4.3+i*1.3);
      g.lineWidth=1.5+.54*curl;
      g.strokeStyle=fur[Math.min(4,Math.max(0,Math.round((8-y)/6+Math.sin(k*13.97+i)+(i===2?.8:0))))];
      g.beginPath();g.moveTo(-6+2*curl,y*.76);
      g.bezierCurveTo(6,y*1.52+3*curl,13,y*.68-2*curl,
        len+4*Math.cos(k*9.8)+5-(i===2?y*y*.12:0),y*(i===2?.83:1)+3*curl+2);
      g.stroke();
    }
    g.restore();
  }
  // Sunlit guard hairs catch the light across joints.
  for(const offset of [-7,-4,3]){
    const [base,hip,bend,tip]=joints;
    g.beginPath();g.moveTo(base.x-6,base.y+offset);
    g.bezierCurveTo(hip.x+3,hip.y+offset-7,bend.x,bend.y+offset+6,tip.x+1,tip.y+offset);
    g.strokeStyle=offset===3?fur[0]:fur[4];g.lineWidth=1.25;g.stroke();
  }
  // The outer locks lift before the ears settle back against the cheeks.
  for(const side of [-1,1]){
    g.save();
    g.translate(side<0?1091:1142,side<0?598:596);g.scale(side,1);
    g.rotate(-energy*(.52+.09*Math.sin(time*6+side)));
    oval(g,6,13,7,15,fur[1],-.28);
    for(let k=0;k<8;k++){
      g.translate(1.46,0);
      stroke(g,"M-5 0Q4 5 1 13Q-2 19 1 26",fur[[3,1,2,0,2,3,1,4][k]],1.85);
    }
    g.restore();
  }
  g.restore();
}

function kingfisher(g:Ink,time:number){
  const t=((time+29)%36)/3.2;
  if(t>1)return;
  const reverse=Math.floor((time+29)/36)%2;
  const u=reverse?1-t:t;
  const wing=Math.sin(53*time);
  g.save();
  g.globalAlpha=Math.min(1,8*t,8*(1-t));
  g.translate(270+875*u,500+116*Math.sin(Math.PI*u)+7*Math.sin(u*4*Math.PI));
  g.scale(reverse?-1:1,1);g.rotate(.48*Math.cos(u*Math.PI));
  g.fillStyle="#154367";g.fill(new Path2D("M-13 -3L-36 -9L-29 1L-11 5Z"));
  oval(g,-3,0,19,10,"#125673",-.07);
  oval(g,1,4,15,6,"#ec8430",-.1);
  oval(g,13,-5,10,9,"#097a92");
  stroke(g,"M5 -11Q11 -16 20 -10","#52d6d8",2);
  stroke(g,"M9 -3L15 -2","#f9ecd1",3);
  oval(g,16,-7,2,2,"#071732");
  g.fillStyle="#182432";g.fill(new Path2D("M20 -9L44 -7L19 -5Z"));
  g.scale(1,wing*.89+.12);
  g.fillStyle="#106296";g.fill(new Path2D("M4 -3Q-5 -31 -36 -30Q-27 -5 -4 4Z"));
  stroke(g,"M1 -2Q-10 -28 -34 -29","#3bc6dc",3);
  for(let j=0;j<4;j++)stroke(g,"M-8 -5L-"+(17+j*5)+" -"+(12+j*5),"#073e69",1.5);
  g.restore();
}

function ducklings(g:Ink,time:number){
  const t=(time+9)%41;
  if(t>19)return;
  g.save();
  g.globalAlpha=Math.min(1,t/2,(19-t)/2);
  for(let i=0;i<3;i++){
    const p=(t-i*.85)/18;
    if(p<0||p>1)continue;
    const x=633-p*161+13*Math.sin(5*p+i),y=594+p*117;
    g.save();g.translate(x,y+Math.cos(5*time+i));g.scale(.52+p*.74,.52+p*.74);
    g.strokeStyle="#fff0c1";g.lineWidth=1.2;
    g.beginPath();g.ellipse(3,6,17+Math.sin(time*5+i)*4,3,0,0,tau);g.stroke();
    oval(g,0,0,11,6,"#efb649");oval(g,3,-2,7,4,"#976039");
    oval(g,-7,-7,6,6,"#ffdc71");oval(g,-9,-8,1.3,1.3,"#322027");
    oval(g,-14,-5,3,1.45,"#d16a25");g.restore();
  }
  g.restore();
}

export function wildlife(g:Ink,view:Landscape,time:number,paintedDucks:boolean){
  if(view.night || !["clear","cloud"].includes(view.sky))return;
  if(view.season==="spring"&&!paintedDucks)ducklings(g,time);
  if(view.season==="autumn"){
    for(const [offset,x] of [[6,843],[0,1379],[11,753]]){
      const t=(time+offset)%17;
      if(t>3.2)continue;
      const y=t<1?240+475*t*t:t<1.46?715-1200*(t-1)*(1.46-t):715;
      g.save();g.translate(x+34*t,y);
      g.globalAlpha=Math.min(1,(3.2-t)*1.6,t*4);
      g.rotate(6*Math.min(t,1.85));
      oval(g,0,0,11,10,"#52231b");oval(g,-1,-1,10,8,"#993d1c");
      oval(g,4,4,6,4,"#edbd78");oval(g,-4,-5,3,1.7,"#ffe0a1",-.35);g.restore();
    }
  }
  kingfisher(g,time);
}
