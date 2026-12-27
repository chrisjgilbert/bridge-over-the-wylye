// Work in units of the original paintings so the wheels, puffs and lights
// follow one clock and stay aligned as the image scales.
export const width = 1983;
export const railY = 418;
export const speed = 133;
export const driver = 14;
export const stroke = 5;
export const puffPeriod = 2*Math.PI*driver/(4*speed);

export function gear(distance:number) {
  const angle=distance/driver;
  return {angle, pilot:distance/8, x:stroke*Math.cos(angle), y:stroke*Math.sin(angle)};
}

export function excursion(time:number) {
  const period=29;
  const elapsed=(time+1260/speed)%(2*period);
  const reverse=elapsed>=period;
  const travel=(elapsed%period)*speed;
  const sign=reverse?-1:1;
  const tip=reverse?width+130-travel:travel-130;
  return {tip,sign,travel,reverse};
}

// The tickets advance 6.5s after the estimated crossing. Even the longest
// illustrated train must have cleared both ends of the scene before then.
export function passenger(secondsToGo:number,reverse:boolean,coaches=2) {
  const length=Math.max(2,Math.min(6,coaches))*.13*width;
  const sign=reverse?-1:1;
  const centre=width/2-sign*secondsToGo*285;
  const left=centre-length/2;
  const front=centre+sign*(length/2-4);
  const rear=centre-sign*(length/2-4);
  return {left,front,rear,sign,visible:left<width+55&&left+length>-55};
}
