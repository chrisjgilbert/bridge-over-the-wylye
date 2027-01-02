import {locations,type Bridge,reportFrom, norwegianForecast, recent, type Weather} from "../lib/landscape";

const headers={Accept:"application/json","User-Agent":"BridgeOverTheWylye/1.0 (https://github.com/chrisjgilbert/bridge-over-the-wylye)"};
async function read(url:string){
  const res=await fetch(url,{headers,signal:AbortSignal.timeout(4300),redirect:"error"});
  if(!res.ok)throw Error("HTTP "+res.status);
  return res;
}

// Keep both the current report and the cached hourly series local to one river.
function weatherAt(bridge:Bridge){
  const {latitude,longitude}=locations[bridge];
  const primary="https://api.open-meteo.com/v1/forecast?latitude="+latitude+"&longitude="+longitude+"&current=weather_code,is_day&timeformat=unixtime&forecast_days=1";
  const backup="https://api.met.no/weatherapi/locationforecast/2.0/compact?lat="+latitude+"&lon="+longitude;
  let cached:Weather|null=null;
  let nextCheck=0;
  let cachedSeries:Parameters<typeof norwegianForecast>[0]|undefined;
  let expires=0;

  async function refresh(){
    let weather:Weather|null=null;
    try{
      const res=await read(primary);
      weather=reportFrom(await res.json(),Date.now());
      if(!weather)console.warn("Open-Meteo returned no recent weather");
    }catch(err){console.warn("Open-Meteo unavailable",String(err))}
    if(!weather){
      try{
        if(!cachedSeries||Date.now()>=expires){
          const res=await read(backup);
          cachedSeries=await res.json() as Parameters<typeof norwegianForecast>[0];
          expires=Math.max(Date.now()+15*60000,Date.parse(res.headers.get("Expires")||"")||0);
        }
        weather=norwegianForecast(cachedSeries,Date.now(),bridge);
        if(!weather)console.warn("MET Norway returned no current interval");
      }catch(err){console.warn("MET Norway unavailable",String(err))}
    }
    if(weather)cached=weather;
    nextCheck=weather?Math.min(weather.at+3600000,Date.now()+15*60000):Date.now()+5*60000;
  }
  return async function currentWeather(){
    // Share the completed forecast only, never a request-bound fetch.
    if(Date.now()>=nextCheck)await refresh();
    const weather=cached&&recent(cached.at,Date.now())?cached:null;
    const ttl=weather?Math.max(0,Math.min(600,Math.floor((nextCheck-Date.now())/1000))):60;
    return {weather,ttl};
  };
}
const forecasts={wylye:weatherAt("wylye"),richmond:weatherAt("richmond")};
export function getWeather(bridge:Bridge="wylye"){
  return forecasts[bridge]();
}
