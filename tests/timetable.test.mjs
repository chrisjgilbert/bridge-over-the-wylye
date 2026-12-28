import {test} from "node:test";
import assert from "node:assert/strict";
import {nextTicket,retainBoard,directions,minute,candidates,recentGoods,passTimes,readPaid,readPublic,dayKey,midnight,plusDays,walk,timetableRows,boardCacheMs,freshBoard} from "../lib/rail.ts";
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
test("Group identical planned freight rows without merging actual trains or other destinations",()=>{
  const plan={at:now,id:"a",dest:"Eastleigh East Yard",cargo:"goods",provisional:true};
  const rows=[plan,{...plan,id:"b",at:now+59000},{...plan,id:"c",dest:"Westbury"},
    {...plan,id:"d",at:now+minute},{...plan,id:"e",cargo:"stone"},
    {...plan,id:"f",provisional:false},{...plan,id:"g",provisional:false}];
  assert.deepEqual(timetableRows(rows).map(r=>r.id),["a","c","e","f","g"]);
  assert.equal(timetableRows([plan]).length,1);
});
test("Two-minute groups are anchored to the earliest plan, regardless of origin, within a London day",()=>{
  const plan={at:now,id:"a",dest:"Westbury",origin:"Eastleigh",cargo:"goods",provisional:true};
  const later={...plan,id:"b",at:now+2*minute};
  assert.deepEqual(timetableRows([later,plan,{...later,id:"c",at:later.at+1},
    {...later,id:"d",origin:"Salisbury"}]).map(t=>t.id),["a","c"]);
  const amended={...plan,id:"works",cargo:"engineering"};
  assert.deepEqual(timetableRows([plan,amended]),[amended]);
  const midnightAt=midnight("2026-12-29");
  assert.equal(timetableRows([{...plan,at:midnightAt-1},{...plan,at:midnightAt}]).length,2);
});
test("Westbury engineering paths share one countdown and never restart after expiry",()=>{
  function works(n,uid){
    const t=service(n,"7X41");
    t.scheduleMetadata.uniqueIdentity="gb-nr:"+uid+":2026-12-28";
    t.origin=[{location:{description:"Eastleigh East Yard"}}];
    t.destination=[{location:{description:"Westbury Down T.C."}}];
    return t;
  }
  const read=at=>readPaid({services:[works(0,"H19176"),works(.5,"H19171")]},west,at,
    {services:[works(30,"H19176"),works(30.5,"H19171")]});
  assert.equal(read(now).length,1);
  assert.equal(read(now)[0].operator,"Engineering train");
  assert.equal(read(now+20*minute).length,0);
  const back=works(0,"H19067");
  [back.origin,back.destination]=[back.destination,back.origin];
  assert.equal(readPaid({services:[back]},east,now,{services:[works(30,"H19067")]})[0].cargo,"engineering");
  const reverse=structuredClone(back);
  reverse.scheduleMetadata.uniqueIdentity="gb-nr:H19129:2026-12-28";
  const grouped=readPaid({services:[back,reverse]},east,now,
    {services:[works(30,"H19067"),works(30,"H19129")]});
  assert.equal(grouped.length,1);
  assert.equal(grouped[0].cargo,"engineering");
  back.origin=[{location:{description:"Another Yard"}}];
  assert.equal(readPaid({services:[back]},east,now,{services:[works(30,"H19067")]})[0].cargo,"goods");
  assert.equal(pair(works(0,"H99999"),works(30,"H99999"))[0].cargo,"goods");
});
test("Local working passes in both directions use bridge mileage and current delay",()=>{
  for(const d of [east,west])for(const passenger of [true,false]){
    const start=service(1,"6V97",{realtimeForecast:iso(3)}),end=service(27);
    start.scheduleMetadata.inPassengerService=passenger;
    const times=n=>passTimes({services:[service(n,"6V97",{realtimeActual:iso(99)})]});
    const u=d===east?6:20,w=d===east?10:14;
    const read=local=>readPaid({services:[start]},d,now,{services:[end]},undefined,local)[0];
    const row=read({upton:times(u),wylye:times(w)});
    assert.equal(row.at,Math.round(now+(u+(w-u)*2546/8140+2)*minute));
    assert.ok(row.localTiming);
    if(!passenger)assert.ok(row.provisional);
    for(const bad of [new Map(),times(33),times(w),times(d===east?12:9),
      passTimes({services:[service(u,"6V97",{isCancelled:true})]})]){
      assert.deepEqual(read({upton:bad,wylye:times(w)}),read());
    }
  }
});
test("Allow one polling interval after cache expiry and reject stale reports",()=>{
  for(const freight of ["detailed","recent"]){
    const b={freight,checked:now};
    assert.ok(freshBoard(b,now+boardCacheMs(b)+50000));
    assert.ok(!freshBoard(b,now+(freight==="detailed"?5:3)*minute));
  }
  assert.ok(2*86400000/boardCacheMs({freight:"detailed"})<900);
});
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
const day="2026-12-28";
const at=time=>Date.parse(day+"T"+time+"Z");
const crossings=(...times)=>times.map(t=>({at:at(t)}));
test("Use a rolling 15 minutes and take the earliest tie from the example",()=>{
  const rows=crossings("10:49","10:56","11:18","11:23");
  assert.deepEqual(walk(rows,now,day),{start:at("10:49"),end:at("10:56"),count:2,goods:0});
  assert.deepEqual(walk(rows,at("10:50"),day),{start:at("11:18"),end:at("11:23"),count:2,goods:0});
  assert.equal(walk(crossings("10:56","11:18"),now,day),undefined);
});
test("Display the first and last train estimates, excluding unused time and provisional trains",()=>{
  const rows=[...crossings("10:56:15","10:49:30","10:54"),{at:at("10:44"),provisional:true}];
  assert.deepEqual(walk(rows,now,day),{start:at("10:49:30"),end:at("10:56:15"),count:3,goods:0});
  const pair=crossings("08:05","08:05");
  assert.deepEqual(walk(pair,at("07:00"),day),{start:at("08:05"),end:at("08:05"),count:2,goods:0});
});
test("Busiest cluster wins across quarter hours, regardless of train type",()=>{
  const rows=[...crossings("09:09","09:15"),{at:at("09:16"),provisional:true},
    {at:at("09:18"),provisional:true},...crossings("11:10","11:14","11:22")];
  rows[0].cargo="stone";
  assert.deepEqual(walk(rows,now,day),{start:at("11:10"),end:at("11:22"),count:3,goods:0});
  assert.deepEqual(walk(rows.slice(0,4),now,day),{start:at("09:09"),end:at("09:15"),count:2,goods:1});
});
test("Stay within the selected 08:00–18:00 day and never start in the past",()=>{
  const rows=crossings("07:59","08:00","08:15","17:45","18:00","18:01");
  assert.deepEqual(walk(rows,at("07:00"),day),{start:at("08:00"),end:at("08:15"),count:2,goods:0});
  assert.deepEqual(walk(rows,now,day),{start:at("17:45"),end:at("18:00"),count:2,goods:0});
  assert.equal(walk(rows,at("17:45")+1000,day),undefined);
  assert.equal(walk(crossings("10:00","10:15:01"),now,day),undefined);
});
test("Walk respects local summer time even on the Sundays when clocks change",()=>{
  for(const [date,utc] of [["2027-03-28","07"],["2027-07-01","07"],["2027-10-31","08"]]){
    const start=Date.parse(date+"T"+utc+":00Z");
    const rows=[-1,0,15].map(n=>({at:start+n*minute}));
    assert.deepEqual(walk(rows,now,date),{start,end:start+15*minute,count:2,goods:0});
  }
});
test("Slower goods animation clears the scenery before the ticket changes",()=>{
  for(const reverse of [true,false]){
    assert.equal(passenger(9,reverse,2,true).visible,true);
    assert.equal(passenger(-13,reverse,2,true).visible,false);
  }
});

import {upcomingSpecials} from "../lib/specials.ts";
test("Planned freight counts down, then clears without claiming a train crossed",()=>{
  const plan={id:"plan",at:now+minute,provisional:true,dest:"Eastleigh",cargo:"goods"};
  const passenger={id:"passenger",at:now+2*minute};
  assert.equal(nextTicket([plan,passenger],now),plan);
  assert.equal(nextTicket([plan,passenger],plan.at),passenger);
  const actual={...plan,provisional:false};
  assert.equal(nextTicket([actual,passenger],plan.at+1000),actual);
  assert.equal(nextTicket([actual,passenger],plan.at+13000),passenger);
  assert.equal(nextTicket([],now),undefined);
  assert.equal(nextTicket(null,now),null);
});
test("Prefer reported trains in a shared minute and show alternative freight destinations once",()=>{
  const plan={id:"plan",at:now+minute,provisional:true,dest:"Kineton",cargo:"goods"};
  const other={...plan,id:"another",dest:"Bicester"};
  const report={...plan,id:"running",at:plan.at+5000,provisional:false};
  assert.equal(nextTicket([plan,plan,other],now).dest,"Kineton or Bicester");
  assert.equal(nextTicket([plan,other,report],now),report);
});
test("Interrupted refreshes preserve recent times, reject expired reports and recover",()=>{
  const previous={checked:now,freight:"detailed"};
  const later={checked:now+2*minute,freight:"detailed"};
  assert.equal(retainBoard(previous,null,now+4*minute),previous);
  assert.equal(retainBoard(later,previous,now+3*minute),later);
  assert.equal(retainBoard(previous,null,now+5*minute),null);
  assert.equal(retainBoard(null,previous,now+6*minute),null);
  assert.equal(retainBoard(previous,later,now+2*minute),later);
});
test("The steam diary includes the local day, then retires old entries",()=>{
  const diary=upcomingSpecials("2026-12-28");
  assert.ok(diary.length>0);
  for (const trip of diary){
    assert.ok(trip.source.startsWith("https://"));
    assert.ok(upcomingSpecials(trip.day).includes(trip));
    assert.ok(!upcomingSpecials(plusDays(trip.day,1)).includes(trip));
  }
});
