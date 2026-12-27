export const dynamic = "force-dynamic";
import {reportFrom, recent, type Weather} from "../../../lib/landscape";

// One fixed point at Sherrington Viaduct. No visitor location or arbitrary upstream queries.
const url="https://api.open-meteo.com/v1/forecast?latitude=51.1528&longitude=-2.0533&current=weather_code,is_day&timeformat=unixtime&forecast_days=1";
let cached:Weather|null=null;
let nextCheck=0;
let pending:Promise<void>|undefined;
async function refresh(){
  try{
    const response=await fetch(url,{signal:AbortSignal.timeout(4500),redirect:"error",cache:"no-store"});
    if(!response.ok) throw Error("Weather unavailable");
    const current=reportFrom(await response.json(),Date.now());
    if(!current) throw Error("No fresh forecast");
    cached=current;
    nextCheck=Date.now()+15*60000;
  }catch{
    // Allow a short disruption without replacing fresh data or blocking railway updates.
    nextCheck=Date.now()+5*60000;
  }
}
export async function GET(){
  if(Date.now()>=nextCheck){
    pending??=refresh().finally(()=>{pending=undefined});
    await pending;
  }
  const weather=cached && recent(cached.at,Date.now()) ? cached : null;
  return Response.json({weather},{headers:{"Cache-Control":weather?
    "public, max-age=120, s-maxage=600":"public, max-age=60"}});
}
