import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import {issue,readBook,remove,totals} from "../server/book.ts";
import {choices,nickname,resolveTicket} from "../lib/stamps.ts";
import {readPublic,directions,minute,example} from "../lib/rail.ts";
const now=Date.parse("2026-12-28T12:00:00Z");
const t={id:"actual-service",dest:"Cardiff Central",at:now,source:"forecast",operator:"GWR",trainClass:"166",coaches:3};
const board={checked:now,tracks:[[t],null],recent:[[],[]]};
const db=()=>{
  const sqlite=new DatabaseSync(":memory:");
  sqlite.exec(readFileSync(new URL("../drizzle/0000_gray_charles_xavier.sql",import.meta.url),"utf8"));
  return async (sql,...values)=>sqlite.prepare(sql).all(...values);
};
const info={kind:"Passenger train",at:now,side:0,season:"winter",sky:"snow",dest:t.dest};
test("One public alias of up to sixteen letters, no contact details or links",()=>{
  for(const bad of ["","  ","A B","ABC123","a.b","<script>","abc@a.com","abcdefghijklmnopq",null,{},42])assert.equal(nickname(bad),null);
  assert.equal(nickname("  Púffin  "),"Púffin");
  assert.equal(nickname("Robin"),"Robin");
});
test("Only the server timetable supplies destinations, and simulated trains are never stampable",()=>{
  const match=resolveTicket({id:t.id,side:0,dest:"Made up",trainClass:"000"},board,now);
  assert.equal(match.details.dest,t.dest);assert.equal(match.details.trainClass,"166");
  assert.equal(resolveTicket({id:t.id,side:1},board,now),null);
  assert.deepEqual(choices({...board,tracks:example(now,now)},now),[]);
  assert.deepEqual(choices(board,now+3*minute),[]);
  for(const dt of [-21*minute,91000])assert.deepEqual(choices({...board,tracks:[[{...t,at:now+dt}],[]]},now),[]);
  const past={...t,at:now-19*minute};
  assert.equal(choices({...board,tracks:[[],[]],recent:[[past,past],[]]},now).length,1);
});
test("Past services remain stampable without changing either countdown",()=>{
  const iso=m=>new Date(now+m*minute).toISOString();
  const past={station:{crs:"WMN"},service_class:"passenger",train:{uid:"R"},destination:{name:"Salisbury"},
    departs:{scheduled:iso(-23),estimate:{type:"actual",at:iso(-23)}},
    calling_points:[{station:{crs:"SAL"},time:{scheduled:iso(-2),estimate:{type:"actual",at:iso(-2)}}}]};
  const recent=[];
  const next=readPublic({type:"ok",generated_at:iso(0),data:[past,{...past,advertised:false}]},directions[0],now,recent);
  assert.deepEqual(next,[]);assert.equal(recent.length,1);assert.equal(recent[0].at,now-16*minute);
});
test("Manual sightings use fixed choices and times within the past hour",()=>{
  const manual={at:now-60*minute,kind:"Steam train",side:-1};
  assert.equal(resolveTicket(manual,null,now).details.kind,"Steam train");
  for(const invalid of [{at:now-62*minute},{at:now+minute},{kind:"A note"},{side:42}])
    assert.equal(resolveTicket({...manual,...invalid},null,now),null);
});
test("Two spotters, one train. Double taps and case variants do not count twice",async()=>{
  const sql=db();
  const add=(user,name)=>issue(sql,user,name,"one",info,now);
  const results=await Promise.all([add("a","Fox"),add("a","FOX"),add("b","Owl")]);
  assert.equal(results[1].error,"already");
  const book=await readBook(sql,"b",100,12);
  assert.equal(book.total,2);assert.equal(book.trains,1);
  assert.deepEqual(book.stamps.map(s=>s.mine),[true,false]);
  assert.ok(!JSON.stringify(book).includes("device"));
  const number=results[0].stamp.number;
  assert.equal(await remove(sql,"b",number),false);
  assert.equal(await remove(sql,"a",number),true);
  assert.equal((await totals(sql)).total,1);
});
test("Paging survives new stamps, and burst limits are enforced in SQLite",async()=>{
  const sql=db();
  for(let i=0;i<12;i++)await issue(sql,"a","Robin","t"+i,info,now);
  const first=await readBook(sql,"a",500,6);
  assert.equal(first.more,true);
  assert.equal((await issue(sql,"a","Robin","next",info,now)).error,"limit");
  assert.ok((await issue(sql,"b","Jay","next",info,now)).stamp);
  const second=await readBook(sql,"a",first.stamps.at(-1).number,6);
  assert.equal(second.more,false);
  assert.equal(new Set([...first.stamps,...second.stamps].map(s=>s.number)).size,12);
});
