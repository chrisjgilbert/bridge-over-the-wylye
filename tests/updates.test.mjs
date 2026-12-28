import {test} from "node:test";
import assert from "node:assert/strict";
import {RailQuota} from "../server/quota.ts";
import {attention,wag} from "../lib/motion.ts";
import {automaticScene} from "../lib/landscape.ts";
import {specials,reviewDue} from "../lib/specials.ts";
import {nextTicket,timetableRows} from "../lib/rail.ts";
import {readFileSync} from "node:fs";

test("Quota respects the provider's remaining budget even on a cold instance",()=>{
  const q=new RailQuota();
  assert.equal(q.observe(new Headers(),1),"");
  assert.equal(q.observe(new Headers({"X-RateLimit-Limit-Day":"1000","X-RateLimit-Remaining-Day":"46"}),1),"Day 46/1000");
  assert.equal(q.allows(4,"calendar",2),false);
  assert.equal(q.allows(2,"live",2),true);
  q.observe(new Headers({"X-RateLimit-Limit-Day":"1000","X-RateLimit-Remaining-Day":"0"}),3);
  assert.equal(q.allows(2,"live",4),false);
  assert.equal(q.allows(2,"live",300004),true);
});
test("RTT keeps room for the next live pair within rolling limits",()=>{
  const q=new RailQuota();
  for(let i=0;i<8;i++)q.record(100);
  assert.equal(q.allows(2,"calendar",100,true),false);
  assert.equal(q.allows(2,"live",100),true);
  q.record(200);q.record(200);
  assert.equal(q.allows(1,"live",201),false);
  assert.equal(q.allows(4,"calendar",60201,true),true);
  for(let i=0;i<90;i++)q.record(70000);
  assert.equal(q.allows(1,"live",140000),false);
  assert.equal(q.allows(2,"live",3700000),true);
});
test("Optional freight never takes a ticket until reported",()=>{
  const plan={provisional:true,cargo:"goods",id:"p",at:75000,dest:"Westbury",asRequired:true};
  const real={...plan,at:81000,provisional:false,id:"r"};
  const scheduled={...plan,asRequired:false,dest:"Bath"};
  assert.equal(nextTicket([plan],0),undefined);
  assert.equal(nextTicket([plan,scheduled],0),scheduled);
  assert.deepEqual(timetableRows([plan,real]),[real]);
  const regular={...plan,asRequired:false,at:plan.at+30000};
  assert.deepEqual(timetableRows([plan,regular]),[regular]);
  assert.equal(nextTicket([real],0),real);
});
test("Dog faces approaching traffic in both directions and tail bones keep their lengths",()=>{
  for(const sign of [1,-1]){
    assert.equal(attention(1118-1700*sign,sign),0);
    assert.equal(attention(1118,sign),1);
    assert.equal(attention(1118+1200*sign,sign),0);
  }
  for(let t=0;t<2;t+=.031){
    const points=wag(t,1);
    for(let i=1;i<4;i++)assert.ok(Math.abs(Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y)-[0,20,23,24][i])<.001);
  }
});
test("Christmas Eve parcels are limited to the local date",()=>{
  for(const [day,expected] of [[23,false],[24,true],[25,false]])
    assert.equal(automaticScene(Date.UTC(2027,11,day,23)).christmasEve,expected);
});
test("Review steam itineraries monthly and more often close to the journey",()=>{
  const entry={...specials[0],checked:"2027-04-10",day:"2027-04-24"};
  assert.equal(reviewDue(entry,"2027-04-16"),false);
  assert.equal(reviewDue(entry,"2027-04-17"),true);
  assert.equal(reviewDue({...entry,checked:"2027-04-22"},"2027-04-23"),true);
  assert.equal(reviewDue(entry,"2027-04-25"),false);
  assert.equal(reviewDue(specials[0],"2027-02-01"),true);
});
test("The standalone board starts on the live view and includes real PNG icons",()=>{
  const json=JSON.parse(readFileSync("public/wylye.webmanifest","utf8"));
  assert.equal(json.start_url,"/");assert.equal(json.display,"standalone");
  for(const icon of [...json.icons,{src:"/apple-touch-icon.png",sizes:"180x180"}]){
    const png=readFileSync("public"+icon.src);
    assert.equal(png.toString("ascii",1,4),"PNG");
    assert.equal(png.readUInt32BE(16)+"x"+png.readUInt32BE(20),icon.sizes);
  }
});
