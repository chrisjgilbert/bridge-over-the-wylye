import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {automaticScene,bridgeQuery,daylight,locations} from "../lib/landscape.ts";
import {routes,nextTicket,readPublic} from "../lib/rail.ts";

test("Each home screen opens its own bridge in local weather with its own station pair",()=>{
  const ids=new Set();
  for(const [bridge,place] of Object.entries(locations)){
    const manifest=JSON.parse(readFileSync("public/"+bridge+".webmanifest","utf8"));
    assert.equal(manifest.start_url,place.path);
    assert.equal(manifest.id,place.path);
    ids.add(manifest.id);
    assert.equal(bridgeQuery(bridge),bridge==="wylye"?"":"?bridge=richmond");
    assert.deepEqual(routes[bridge].map(d=>d.from),bridge==="wylye"?["WMN","SAL"]:["TWI","RMD"]);
    for(const icon of manifest.icons)assert.ok(readFileSync("public"+icon.src).length>0);
  }
  assert.equal(ids.size,2);
});

test("The two bridges have distinct local sunrises in British Summer Time",()=>{
  const now=Date.parse("2026-06-21T03:47:00Z");
  assert.ok(daylight(now,"richmond").sunrise<now);
  assert.ok(daylight(now,"wylye").sunrise>now);
  assert.equal(automaticScene(now,null,"richmond").period,"morning");
  assert.equal(automaticScene(now,null,"wylye").period,"night");
});

test("Ticket rollover follows the estimated crossing, even late in the displayed minute",()=>{
  const now=Date.parse("2027-01-02T10:23:00Z");
  const iso=n=>new Date(now+n*60000).toISOString();
  const [train]=readPublic({type:"ok",generated_at:iso(0),data:[{
    train:{uid:"fast",operator:{code:"SW"}},station:{crs:"TWI"},departs:{scheduled:iso(0)},
    destination:{name:"London Waterloo"},service_class:"passenger",
    calling_points:[{station:{crs:"RMD"},time:{scheduled:iso(4)}}]
  }]},routes.richmond[0],now);
  assert.equal(train.at,now+149760);
  assert.equal(nextTicket([train],now+145000),train);
  assert.equal(nextTicket([train],now+160000),undefined);
});
