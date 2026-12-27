export const dynamic = "force-dynamic";
import {reportFrom, norwegianForecast, recent, type Weather} from "../../../lib/landscape";

// The queries are fixed to the public viaduct. No visitor location is requested.
const primary="https://api.open-meteo.com/v1/forecast?latitude=51.1528&longitude=-2.0533&current=weather_code,is_day&timeformat=unixtime&forecast_days=1";
const backup="https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=51.1528&lon=-2.0533";
const headers={Accept:"application/json","User-Agent":"BridgeOverTheWylye/1.0 (https://github.com/chrisjgilbert/bridge-over-the-wylye)"};
let cached:Weather|null=null;
let nextCheck=0;
let pending:Promise<void>|undefined;
let cachedSeries:Parameters<typeof norwegianForecast>[0]|undefined;
let expires=0;

async function read(url:string){
  const res=await fetch(url,{headers,signal:AbortSignal.timeout(4300),redirect:"error"});
  if(!res.ok)throw Error("HTTP "+res.status);
  return res;
}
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
      weather=norwegianForecast(cachedSeries,Date.now());
      if(!weather)console.warn("MET Norway returned no current interval");
    }catch(err){console.warn("MET Norway unavailable",String(err))}
  }
  if(weather)cached=weather;
  nextCheck=weather?Math.min(weather.at+3600000,Date.now()+15*60000):Date.now()+5*60000;
}
export async function GET(){
  if(Date.now()>=nextCheck){
    pending??=refresh().finally(()=>{pending=undefined});
    await pending;
  }
  const weather=cached&&recent(cached.at,Date.now())?cached:null;
  const ttl=weather?Math.max(0,Math.min(600,Math.floor((nextCheck-Date.now())/1000))):60;
  return Response.json({weather},{headers:{"Cache-Control":"public, max-age="+Math.min(120,ttl)+", s-maxage="+ttl}});
}
