import {test} from "node:test";
import assert from "node:assert/strict";
import {directions,minute,candidates,recentGoods,readPaid,readPublic,dayKey,midnight,plusDays,walk} from "../lib/rail.ts";
import {passenger} from "../lib/motion.ts";

const [east,west]=directions;
const now=Date.parse("2026-12-28T09:00:00Z"),iso=n=>new Date(now+n*minute).toISOString();
const report={train:{id:"123",headcode:"6O35"},location:{crs:"WMN"},event:"departure",off_route:false,time:{estimate:{type:"actual",at:iso(-2)}}};
const status={type:"ok",generated_at:iso(0),live_data:{type:"arriving"}};
const run={train:report.train,origin:{name:"Whatley Quarry"},destination:{name:"Fareham Hanson Aggs (FLHH)"},progress:{type:"running"}};
test("Match recent goods departures with the dated running train and route",()=>{
  const events=[report,{...report,event:"arrival"},{...report,off_route:true},{...report,train:{id:"456",headcode:"5Z55"}}];
  assert.deepEqual(candidates({...status,data:events},east,now),[report]);
  assert.equal(candidates({...status,generated_at:iso(10),data:events},east,now+10*minute).length,0);
  const find=(r,d=east)=>recentGoods(report,{...status,data:[r]},d);
  assert.equal(find(run).cargo,"stone");
  assert.equal(find(run).at,now+7*minute);
  assert.equal(find(run,west),undefined);
  assert.equal(find({...run,progress:{type:"cancelled"}}),undefined);
  assert.equal(find({...run,destination:{name:"Bath"}}),undefined);
  assert.equal(find({...run,progress:{type:"running",last_report:{location:{name:"Wishford"}}}}),undefined);
  assert.throws(()=>candidates({...status,generated_at:iso(-8),data:events},east,now));
});
function service(n,code="6V97",extra={}){
  return {scheduleMetadata:{uniqueIdentity:"gb-nr:123:2026-12-28",modeType:"TRAIN",trainReportingIdentity:code,inPassengerService:false},
    temporalData:{pass:{scheduleInternal:iso(n),...extra}},destination:[{location:{description:"Merehead Quarry"}}]};
}
const pair=(a,b)=>readPaid({services:[a]},west,now,{services:[b]});
test("Require an actual pass for a countdown. Match train, direction and both stations.",()=>{
  const a=service(4),b=service(30);
  assert.equal(pair(a,b)[0].provisional,true);
  const [live]=pair(service(4,"6V97",{realtimeActual:iso(-1)}),b);
  assert.equal(live.provisional,false);assert.equal(live.cargo,"stone");
  assert.equal(live.at,now-minute+Math.round(.66*26*minute));
  assert.deepEqual(pair(b,a),[]);
  assert.deepEqual(pair(a,service(30,"6V97",{isCancelled:true})),[]);
  assert.deepEqual(pair(a,service(30,"6V97",{realtimeActual:iso(-1)})),[]);
  assert.deepEqual(pair(service(4,"5Z99"),b),[]);
  assert.deepEqual(pair(service(4,"6Q10"),b),[]);
  b.scheduleMetadata.uniqueIdentity="other";
  assert.deepEqual(pair(a,b),[]);
});
test("Return more than six departures without repeating a train",()=>{
  const data=Array.from({length:19},(_,i)=>({train:{uid:"T"+i},station:{crs:"WMN"},destination:{name:"Salisbury"},
    service_class:"passenger",departs:{scheduled:iso(30*i)},calling_points:[{station:{crs:"SAL"},time:{scheduled:iso(30*i+21)}}]}));
  assert.equal(readPublic({...status,data:[...data,data[0]]},east,now).length,19);
});
test("Local calendar boundaries follow UK clock changes",()=>{
  for(const [day,hours] of [["2027-03-28",23],["2027-10-31",25],["2026-12-31",24]]){
    const end=midnight(plusDays(day,1));
    assert.equal(end-midnight(day),hours*60*minute);
    assert.equal(dayKey(end-1),day);
  }
});
test("Walk favours daylight, confirmed freight and a buffer either side",()=>{
  const suggest=ts=>walk(ts,now,now+30*minute,now+160*minute);
  const row=(n,extra)=>({at:now+n*minute,...extra});
  assert.equal(suggest([row(31),row(35),row(47,{provisional:true})]),undefined);
  assert.deepEqual(suggest([row(35),row(45),row(60),row(110),row(130,{cargo:"stone"})]),{start:now+105*minute,end:now+150*minute,count:2,goods:1});
});
test("Slower goods animation clears the scenery before the ticket changes",()=>{
  for(const reverse of [true,false]){
    assert.equal(passenger(9,reverse,2,true).visible,true);
    assert.equal(passenger(-13,reverse,2,true).visible,false);
  }
});
