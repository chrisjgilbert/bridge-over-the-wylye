import {test} from "node:test";
import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {localSeason,automaticScene,previewScene,illustration,skyFor,reportFrom,seasons,skies} from "../lib/landscape.ts";
const now=Date.parse("2026-12-27T15:00:00Z");

test("Sherrington changes season at midnight in London, including BST",()=>{
  for(const [date,season] of [
    ["2026-01-01","winter"],["2026-02-28T23:59Z","winter"],["2026-03-01","spring"],
    ["2026-05-31T23:00Z","summer"],["2026-08-31T22:59Z","summer"],
    ["2026-08-31T23:00Z","autumn"],["2026-12-01","winter"]
  ])assert.equal(localSeason(Date.parse(date)),season);
});

test("Observe the WMO distinction between cloud, fog, rain, snow and thunder",()=>{
  for(const [sky,codes] of Object.entries({
    clear:[0,1,2], cloud:[3],mist:[45,48],rain:[51,53,55,56,57,61,63,65,66,67,80,81,82],
    snow:[71,73,75,77,85,86], storm:[95,96,97,99]
  })) for(const code of codes)assert.equal(skyFor(code),sky);
  for(const code of [null,"0",undefined,-1,36])assert.equal(skyFor(code),null);
});

test("Only accept recent reports and revert to the seasonal view on expiry",()=>{
  const current={time:now/1000,weather_code:71,is_day:0};
  const report=reportFrom({current},now);
  assert.deepEqual(report,{sky:"snow",night:true,at:now});
  assert.equal(illustration(automaticScene(now,report)),"snow");
  assert.equal(illustration(automaticScene(now+3600000,report)),"frost");
  assert.equal(automaticScene(now+3600000,report).report,false);
  for(const t of [now+3600000,now-3600000])assert.equal(reportFrom({current},t),null);
  assert.equal(reportFrom({},now),null);
  assert.equal(reportFrom({current:{...current,is_day:null}},now),null);
});
test("Preview links are limited to valid artwork and all season and weather combinations exist",()=>{
  const art=new Set();
  for(const season of seasons){
    for(const sky of skies){
      const v=previewScene(season+"-"+sky);
      assert.equal(v.preview,true);
      assert.equal(v.report,false);
      const picture=illustration(v);
      art.add(picture);
      assert.ok(existsSync(new URL("../public/scenes/"+picture+".webp",import.meta.url)));
    }
    assert.notEqual(illustration(previewScene(season)),illustration(previewScene(season+"-rain")));
  }
  assert.equal(art.size,9);
  for(const invalid of ["../","winter-tornado","spring-rain-snow",null,""])assert.equal(previewScene(invalid),null);
});
