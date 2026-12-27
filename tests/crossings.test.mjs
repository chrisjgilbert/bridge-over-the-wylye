import {test} from "node:test";
import assert from "node:assert/strict";
import {directions,minute,londonTime,readPublic,readPaid,example} from "../lib/rail.ts";

const now=Date.parse("2026-12-19T09:42:00Z"), iso=n=>new Date(now+n*minute).toISOString();
const [east,west]=directions;
function dep(d, delay=0){
  return {
    train:{uid:"Y03803",operator:{name:"Great Western Railway",code:"GW"}},
    destination:{name:"Cardiff Central"},station:{crs:d.from},service_class:"passenger",advertised:true,
    departs:{scheduled:iso(0),estimate:{type:"actual",at:iso(delay)}},coaches:3,
    calling_points:[{station:{crs:d.to}, time:{scheduled:iso(d.minutes===7?21:20),estimate:{type:"forecast",at:iso((d.minutes===7?21:20)+delay)}}}]
  };
}
const reply=(...rows)=>({type:"ok",data:rows,generated_at:iso(0),live_data:{type:"arriving"}});
test("Only time departures calling in the other direction. Carry live delays across the valley.",()=>{
  assert.deepEqual(readPublic(reply(dep(west),dep(east,2),dep(east,2)),east,now).map(s=>s.at),[now+9*minute]);
  const t=readPublic(reply(dep(west)),west,now)[0];
  assert.equal(t.dest,"Cardiff Central");assert.equal(t.at,now+14*minute);
  assert.equal(t.operator,"GWR");assert.equal(t.source,"forecast");assert.equal(t.coaches,3);
});
test("Include services that already left the station until the bridge time passes",()=>{
  assert.equal(readPublic(reply(dep(east,-3)),east,now).length,1);
  assert.equal(readPublic(reply(dep(west,-16)),west,now).length,0);
});
test("Hide buses, non-public trains, skipped calls, past arrivals, cancellations and indefinite delays",()=>{
  const x=dep(east);
  const f=(type)=>({...x,calling_points:[{station:{crs:"SAL"},time:{estimate:{type}}}]});
  const rows=reply(f("cancelled"),f("actual"),{...x,advertised:false},{...x,service_class:"bus"},
    {...x,calling_points:[]},{...x,departs:{estimate:{type:"cancelled"}}},{...x,departs:{estimate:{type:"delayed_no_estimate"}}});
  assert.equal(readPublic(rows,east,now).length,0);
});
test("No spurious live forecasts on timetable-only or unhealthy feeds",()=>{
  const service=dep(west);service.departs.estimate={type:"no_information"};
  const r=reply(service);
  assert.equal(readPublic(r,west,now)[0].source,"timetable");
  assert.equal(readPublic({...reply(dep(west)),live_data:{type:"impaired"}},west,now)[0].source,"timetable");
  assert.throws(()=>readPublic({...r,generated_at:iso(-8)},west,now));
});
test("Use allocation index from the current stop, suppress unknowns",()=>{
  const s={scheduleMetadata:{modeType:"TRAIN",operator:{code:"GW"},uniqueIdentity:"gb-nr:TEST:2026-12-19",
    allocations:[{allocationIndex:0,leadingClass:"166"},{allocationIndex:1,leadingClass:"158",passengerVehicles:2}]},
    locationMetadata:{allocationIndex:1},temporalData:{departure:{realtimeForecast:iso(12)}},
    destination:[{location:{description:"Cardiff Central"}}]};
  const [r]=readPaid({services:[s]},west,now);
  assert.equal(r.trainClass,"158");assert.equal(r.coaches,2);assert.equal(r.at,now+26*minute);
  s.locationMetadata.allocationIndex=4;
  assert.equal(readPaid({services:[s]},west,now)[0].trainClass,undefined);
  s.temporalData.displayAs="DIVERTED";
  assert.equal(readPaid({services:[s]},west,now).length,0);
});
test("UK clock and summer time including midnight",()=>{
  assert.equal(londonTime.format(now),"09:42");
  assert.equal(londonTime.format(Date.parse("2026-07-01T23:15:00Z")),"00:15");
});
test("The fallback cycles independently on both tracks and stays labelled",()=>{
  for (const elapsed of [0,28,32,73,86,232,600,3916,86405]){
    const ts=now+elapsed*1000;
    const pair=example(ts,now);
    for (const [a,b] of pair){
      assert.equal(a.source,"demo");assert(a.at>=ts-6500);assert(b.at>a.at);
    }
  }
});
