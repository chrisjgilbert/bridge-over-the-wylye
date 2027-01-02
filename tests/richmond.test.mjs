import {test} from "node:test";
import assert from "node:assert/strict";
import {dayKey, londonTime, minute, nextTicket, readPublic, richmondDirections} from "../lib/rail.ts";

const [east,west]=richmondDirections;
const now=Date.parse("2026-07-01T23:58:00+01:00");
const iso=n=>new Date(now+n*minute).toISOString();
const time=(scheduled,type,live)=>({
  scheduled:iso(scheduled),
  estimate:type?{type,at:live===undefined?undefined:iso(live)}:undefined
});
const stop=(crs,...args)=>({station:{crs},time:time(...args)});
function service(d,departs,...calling_points){
  return {
    train:{uid:"X01001",operator:{code:"SW",name:"South Western Railway"}},
    station:{crs:d.from},service_class:"passenger",advertised:true,coaches:10,
    destination:{name:d===east?"London Waterloo":"Reading"},departs,calling_points
  };
}
const reply=(...data)=>({type:"ok",live_data:{type:"arriving"},generated_at:iso(0),data});
const rows=(d,...data)=>readPublic(reply(...data),d,now);
const minutes=train=>Math.round((train.at-now)/minute);

test("Fast trains use Twickenham and Richmond, stoppers use the shorter St Margarets section",()=>{
  assert.deepEqual(richmondDirections.map(d=>[d.from,d.to]),[["TWI","RMD"],["RMD","TWI"]]);
  for(const d of [east,west]){
    // Five minutes over 125 chains, with the bridge 47 chains from Richmond.
    const fast=service(d,time(0),stop(d.to,5));
    const local=service(d,time(10),stop("SMG",d===east?14:12),stop(d.to,16));
    const track=rows(d,local,fast,fast);
    assert.deepEqual(track.map(minutes),d===east?[3,15]:[2,11]);
    assert.equal(track[0].operator,"South Western Railway");
    assert.equal(track[0].coaches,10);
    assert.equal(track[0].source,"timetable");
  }
});

test("Use the latest approach report and carry its delay across missing estimates",()=>{
  const delayed=service(east,time(-10,"actual",-1),stop("SMG",-8),stop("RMD",-6));
  const [first]=rows(east,delayed);
  assert.equal(minutes(first),2);
  assert.equal(first.source,"forecast");
  delayed.calling_points[0]=stop("SMG",-8,"actual",0);
  assert.equal(minutes(rows(east,delayed)[0]),1);
  delayed.calling_points[1]=stop("RMD",-6,"forecast",5);
  assert.equal(minutes(rows(east,delayed)[0]),2);
});

test("A downstream delay alone shifts the whole leg when no approach time is available",()=>{
  const train=service(west,time(-5),stop("SMG",-3,"forecast",5),stop("TWI",1,"forecast",9));
  const [crossing]=rows(west,train);
  assert.equal(minutes(crossing),4);
  assert.equal(crossing.source,"forecast");
});

test("An outdated forecast before an actual departure cannot erase a crossing",()=>{
  const train=service(west,time(-4,"actual",0),stop("SMG",-1,"forecast",-1),stop("TWI",2,"forecast",6));
  const [crossing]=rows(west,train);
  assert.equal(minutes(crossing),2);
  assert.equal(crossing.source,"forecast");
});

test("A skipped St Margarets stop still crosses the river, an actual arrival there from Richmond has passed it",()=>{
  for(const d of [east,west]){
    const skipped=service(d,time(0),stop("SMG",2,"cancelled"),stop(d.to,5));
    assert.deepEqual(rows(d,skipped).map(minutes),[d===east?3:2]);
  }
  const passed=service(west,time(-2),stop("SMG",1,"actual",0),stop("TWI",4));
  assert.deepEqual(rows(west,passed),[]);
});

test("Exclude unrelated routes, wrong directions, buses, cancellations and indefinite delays",()=>{
  const fast=service(east,time(0),stop("RMD",4));
  assert.deepEqual(rows(east,
    service(west,time(0),stop("TWI",4)),
    service(east,time(0),stop("HOU",3),stop("RMD",8)),
    service(east,time(0),stop("SMG",2),stop("HOU",4),stop("RMD",8)),
    service(east,time(0),stop("SMG",2)),
    service(east,time(0),stop("RMD",4,"actual",0)),
    service(east,time(0),stop("RMD",4,"cancelled")),
    service(east,time(0),stop("SMG",2,"delayed_no_estimate"),stop("RMD",4)),
    {...fast,advertised:false},{...fast,service_class:"bus"},
    {...fast,departs:time(0,"delayed_no_estimate")},{...fast,departs:time(0,"cancelled")}
  ),[]);
});

test("A malformed St Margarets call neither invents a fast train nor hides other departures",()=>{
  const malformed=service(east,time(0),{station:{crs:"SMG"}},stop("RMD",4));
  const valid=service(east,time(10),stop("RMD",15));
  assert.deepEqual(rows(east,malformed,valid).map(minutes),[13]);
});

test("London Waterloo can be in either direction. Identify westbound loop services by their calls",()=>{
  for(const [crs,via] of [["KNG","Kingston"],["HOU","Hounslow"]]){
    const loop=service(west,time(0),stop("TWI",4),stop(crs,15));
    loop.destination.name="London Waterloo";
    assert.equal(rows(west,loop)[0].dest,"London Waterloo via "+via);
  }
  const direct=service(east,time(0),stop("RMD",4));
  assert.equal(rows(east,direct)[0].dest,"London Waterloo");
});

test("An impaired Richmond feed falls back to scheduled times. A stale feed is rejected",()=>{
  const feed=reply(service(east,time(0,"forecast",8),stop("RMD",5,"forecast",13)));
  const [scheduled]=readPublic({...feed,live_data:{type:"impaired"}},east,now);
  assert.equal(scheduled.source,"timetable");
  assert.equal(minutes(scheduled),3);
  assert.throws(()=>readPublic({...feed,generated_at:iso(-5)},east,now));
});

test("A late departure can cross after London midnight, within a rolling 24 hours",()=>{
  const track=rows(east,...[0,400,1440].map(n=>service(east,time(n),stop("RMD",n+5))));
  assert.deepEqual(track.map(minutes),[3,403]);
  assert.equal(dayKey(now),"2026-07-01");
  assert.equal(dayKey(track[0].at),"2026-07-02");
  assert.equal(londonTime.format(track[0].at),"00:01");
  assert.equal(nextTicket(track,now+2*minute),track[0]);
  assert.equal(nextTicket(track,now+4*minute),track[1]);
});
