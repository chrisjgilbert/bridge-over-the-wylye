import {test} from "node:test";
import assert from "node:assert/strict";
import {passenger,gear,width,driver,excursion,stroke,speed,puffPeriod} from "../lib/motion.ts";
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<.0001);
test("All coaches clear the scene before the board changes, in both directions",()=>{
  for(const reverse of [true,false]){
    for(const n of [2,3,4,5,6]){
      const centre=passenger(0,reverse,n);
      assert.ok(centre.visible);
      close((centre.front+centre.rear)/2,width/2);
      assert.equal(passenger(-6.5,reverse,n).visible,false);
      assert.equal(passenger(6.5,reverse,n).visible,false);
      assert.ok((centre.left-passenger(1,reverse,n).left)*centre.sign>0);
    }
  }
});
test("The return trip is a mirror image and the engine turns offstage",()=>{
  const outbound=excursion(0),back=excursion(29);
  assert.equal(outbound.sign,-back.sign);
  close(outbound.tip+back.tip,width);
  close(excursion(58).tip,outbound.tip);
  const turning=29-1260/speed;
  assert.ok(excursion(turning-.01).tip>width+725);
  assert.ok(excursion(turning+.01).tip>width);
});
test("Coupling rods stay on the crank pins and steam beats follow wheel travel",()=>{
  for(const t of [0,.25,1,2,9,14]){
    const pos=gear(t*speed);
    close(Math.hypot(pos.x,pos.y),stroke);
    close(pos.angle*driver,pos.pilot*8);
  }
  close(gear(4*puffPeriod*speed).angle,Math.PI*2);
});
