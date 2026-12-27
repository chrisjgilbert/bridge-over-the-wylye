import {test} from "node:test";
import assert from "node:assert/strict";
import {paintingHeight,railY,stream,passenger,gear,width,driver,engineScale,engineLength,excursion,stroke,speed,puffPeriod} from "../lib/motion.ts";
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
  assert.ok(excursion(turning-.01).tip>width+engineLength);
  assert.ok(excursion(turning+.01).tip>width);
  for (let t=0;t<58;t+=.1){
    const {tip,sign,onStage}=excursion(t);
    const back=tip-sign*engineLength;
    if(!onStage)assert.ok(sign===1 ? back>width : back<0);
  }
});
test("Coupling rods stay on the crank pins and steam beats follow wheel travel",()=>{
  for(const t of [0,.25,1,2,9,14]){
    const pos=gear(t*speed);
    close(Math.hypot(pos.x,pos.y),stroke);
    close(pos.angle*driver,pos.pilot*8*engineScale);
  }
  close(gear(4*puffPeriod*speed).angle,Math.PI*2);
});

test("The winter footpath stays clear of water and passing reflections",()=>{
  const bend=stream(0), near=stream(1);
  assert.ok(bend.x>590 && bend.x<675 && near.x<480);
  for(let n=0;n<=100;n++){
    const {x,y,half}=stream(n/100);
    assert.ok(y>railY && y<paintingHeight);
    assert.ok(x-half>310 && x+half<740);
  }
});
