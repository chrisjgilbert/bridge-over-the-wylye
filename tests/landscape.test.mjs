import {test} from "node:test";
import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {daylight,dayPeriod,sceneKey,periods,norwegianForecast,localSeason,automaticScene,previewScene,illustration,skyFor,reportFrom,seasons,skies,walkDetails} from "../lib/landscape.ts";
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
  assert.deepEqual(report,{sky:"snow",night:true,at:now,provider:"Open-Meteo"});
  assert.equal(illustration(automaticScene(now,report)),"snow-day");
  assert.equal(illustration(automaticScene(now+3600000,report)),"winter");
  assert.equal(automaticScene(now+3600000,report).report,null);
  for(const t of [now+3600000,now-3600000])assert.equal(reportFrom({current},t),null);
  assert.equal(reportFrom({},now),null);
  assert.equal(reportFrom({current:{...current,is_day:null}},now),null);
});
test("The Sherrington day follows sunrise, British local noon and seasonal sunset",()=>{
  const june=daylight(Date.parse("2026-06-21T12:00Z"));
  const december=daylight(Date.parse("2026-12-21T12:00Z"));
  const near=(ms,time)=>assert.ok(Math.abs(ms-Date.parse(time))<8*60000);
  near(june.sunrise,"2026-06-21T03:52Z");
  near(june.sunset,"2026-06-21T20:27Z");
  near(december.sunrise,"2026-12-21T08:09Z");
  near(december.sunset,"2026-12-21T16:03Z");
  for(const [t,p] of [
    ["2026-03-29T10:59Z","morning"],["2026-03-29T11:00Z","afternoon"],
    ["2026-10-25T11:59Z","morning"],["2026-10-25T12:00Z","afternoon"],
    ["2026-12-21T07:00Z","night"],["2026-06-21T07:00Z","morning"],
    ["2026-06-21T19:00Z","afternoon"],["2026-12-21T19:00Z","night"],
    ["2026-06-21T20:00Z","evening"],["2026-12-21T16:00Z","evening"]
  ])assert.equal(dayPeriod(Date.parse(t)),p,t);
  for(const {sunrise,sunset} of [june,december]){
    assert.equal(dayPeriod(sunrise-1000),"night");
    assert.equal(dayPeriod(sunrise+1000),"morning");
    assert.equal(dayPeriod(sunset+24*60000),"evening");
    assert.equal(dayPeriod(sunset+26*60000),"night");
  }
});

test("Time changes even when the latest forecast has not been refreshed",()=>{
  const t=Date.parse("2026-01-09T16:10Z");
  const report={sky:"rain",provider:"MET Norway",night:false,at:t};
  assert.equal(automaticScene(t,report).period,"evening");
  const dark=automaticScene(t+40*60000,report);
  assert.equal(dark.sky,"rain");
  assert.equal(dark.night,true);
  assert.equal(dark.period,"night");
  assert.equal(automaticScene(t+60*60000,report).report,null);
  assert.equal(automaticScene(t+60*60000,report).night,true);
});

test("All 96 scene combinations round trip, with complete, season-specific art",()=>{
  const art=new Set(),keys=new Set();
  for(const season of seasons){
    for(const period of periods){
      for(const sky of skies){
        const key=sceneKey({season,sky,period});
        const v=previewScene(key);
        assert.deepEqual(v,{season,sky,period,preview:true,report:null,night:period==="night"});
        const picture=illustration(v);
        art.add(picture);
        keys.add(key);
        assert.ok(existsSync(new URL("../public/scenes/"+picture+".webp",import.meta.url)),picture);
      }
      const distinct=new Set(["clear","rain","cloud"].map(sky=>illustration({season,sky,period})));
      assert.equal(distinct.size,3);
    }
    const pictures=["morning","afternoon","night"].map(period=>illustration({season,period,sky:"clear"}));
    assert.equal(new Set(pictures).size,3);
  }
  assert.equal(keys.size,96);
  assert.equal(art.size,22);
});
test("The little guard has one scarf and a matching visitor in every scene",()=>{
  const friends={winter:"robin",spring:"bee",summer:"butterfly",autumn:"hedgehog"};
  const builtIn=new Set(["snow","snow-day","frost","winter","winter-morning"]);
  const assets=new Set(["guard"]);
  for(const season of seasons)for(const period of periods)for(const sky of skies){
    const view={season,sky,period};
    const {fabric,sprite,name,accessory}=walkDetails(view);
    assert.equal(fabric===null,builtIn.has(illustration(view)));
    assert.equal(friends[season],sprite);
    assert.ok(name.length>0);
    if(sky==="snow"||season==="autumn")assert.equal(accessory,"red scarf");
    if(fabric){
      assert.equal(accessory,fabric==="wool"?"red scarf":"red neckerchief");
      assets.add(fabric);
    }
    assets.add(sprite);
  }
  assert.equal(assets.size,7);
  for(const key of assets)assert.ok(existsSync(new URL("../public/walk/"+key+".webp",import.meta.url)),key);
});
test("Links from the first storybook keep working and unsupported settings use local weather",()=>{
  for(const [q,image] of [["winter","frost"],["winter-snow","snow"],["winter-rain","rain"],
    ["summer","summer"],["spring-rain","spring-wet"],["autumn-night","autumn-night"],
    ["winter-sunny-afternoon","winter"],["summer-overcast-morning","summer-cloud"]]){
    assert.equal(illustration(previewScene(q)),image);
  }
  for(const invalid of ["../","winter-tornado","spring-rain-snow","autumn-rain-night-","winter--night","spring-evening-snow","spring-storm-dawn","",null,"__proto__"]){
    assert.equal(previewScene(invalid),null);
  }
});

test("MET Norway selects the current hour, without accidentally showing tomorrow's weather",()=>{
  const row=(at,code)=>({time:new Date(at).toISOString(),data:{next_1_hours:{summary:{symbol_code:code}}}});
  const data={properties:{timeseries:[row(now-3600000,"fog"),row(now,"lightrainshowers_day"),row(now+3600000,"clearsky_night")]}};
  assert.deepEqual(norwegianForecast(data,now+15000),{sky:"rain",night:false,at:now,provider:"MET Norway"});
  assert.equal(norwegianForecast(data,now+3600000).night,true);
  assert.equal(norwegianForecast(data,now+7200000),null);
  assert.equal(norwegianForecast({},now),null);
});
