// Work in units of the original paintings so the wheels, puffs and lights
// follow one clock and stay aligned as the image scales.
export const width = 1983;
// The footpath brings the viewer much closer to the train than the valley view.
export const engineScale = 1.38;
export const engineLength = 725 * engineScale;
export const coachFraction = .18;
export const paintingHeight = 793;
export const speed = 133;
export const driver = 14 * engineScale;
export const stroke = 5;
export const puffPeriod = 2*Math.PI*driver/(4*speed);

export function gear(distance:number) {
  const angle=distance/driver;
  return {angle, pilot:distance/(8*engineScale), x:stroke*Math.cos(angle), y:stroke*Math.sin(angle)};
}

export function excursion(time:number) {
  const period=29;
  const elapsed=(time+1260/speed)%(2*period);
  const reverse=elapsed>=period;
  const travel=(elapsed%period)*speed;
  const sign=reverse?-1:1;
  const tip=reverse?width+130-travel:travel-130;
  return {tip,sign,travel,reverse,onStage:travel < width+130+engineLength+45};
}

// The tickets advance 6.5s after the estimated crossing. Even the longest
// illustrated train must have cleared both ends of the scene before then.
export function passenger(secondsToGo:number,reverse:boolean,coaches=2,freight=false) {
  const length=span(coaches,freight)*width;
  const sign=reverse?-1:1;
  const centre=width/2-sign*secondsToGo*(freight?205:350);
  const left=centre-length/2;
  const front=centre+sign*(length/2-6);
  const rear=centre-sign*(length/2-6);
  return {left,front,rear,sign,visible:left<width+55&&left+length>-55};
}

// Coordinates shared by the nine woodland paintings. The path is on the right.
// The near bank curves left towards the viewer after a bend under the bridge.
export const railY = 392;
export function stream(progress:number) {
  const d = Math.max(0,Math.min(progress,1));
  const y = 586 + d*184;
  const x = 627 + 25*Math.sin(2*Math.PI*d) - d*217;
  const half = 18+Math.min(1,d*3)*44;
  return {x,y,half};
}

export function span(coaches=2,freight=false){
  return (freight?(12*145+228)/260:Math.max(2,Math.min(6,coaches)))*coachFraction;
}

// The nose of a real service reaches the middle before its centre does.
// A small lead gives the dog time to listen before the cab appears.
export function attention(front:number,sign:number){
  const distance=(front-1118)*sign;
  const t=Math.min(1,(distance+1140)/450,(1000-distance)/570);
  return t<=0?0:t*t*(3-2*t);
}

// A chain of three short bones. The tuft follows the root with a delay.
export function wag(time:number,energy:number){
  let x=1258,y=641;
  const joints=[{x,y}];
  for(let i=0;i<3;i++){
    const angle=[1.02,.89,.38][i]+energy*(.64*Math.sin(time*11-i*.6)-.57);
    const length=[20,23,24][i];
    x+=length*Math.cos(angle);
    y+=length*Math.sin(angle);
    joints.push({x,y});
  }
  return joints;
}
