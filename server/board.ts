
import {directions, londonTime, minute, readPaid, readPublic, type Board,type Crossing, type Direction} from "../lib/rail";

const cacheFor=45000;
let last: Board|undefined;
const pauseUntil=new Map<string,number>();
async function query(url:URL,token?:string) {
  if((pauseUntil.get(url.host)||0)>Date.now())throw new Error("Backoff");
  const response=await fetch(url,{
    headers:{Accept:"application/json","User-Agent":"WylyeBridge/1.0 (personal rail board)",
      ...(token?{Authorization:"Bearer "+token}:{})},
    signal:AbortSignal.timeout(4800),redirect:"error"
  });
  if(!response.ok){
    const delay=Number(response.headers.get("Retry-After"));
    if(delay>0||response.status===429)pauseUntil.set(url.host,Date.now()+Math.max(cacheFor,(delay||60)*1000));
    throw new Error("Rail service unavailable");
  }
  return response.status===204?{services:[]}:response.json();
}
async function direction(d:Direction,now:number,token?:string){
  const early=now-40*minute;
  const recent:Crossing[]=[];
  if(token){
    const url=new URL("https://data.rtt.io/rtt/location");
    url.search=new URLSearchParams({code:"gb-nr:"+d.from,filterTo:"gb-nr:"+d.to,
      detailed:"true",timeFrom:new Date(early).toISOString(),timeWindow:"240"}).toString();
    try{
      const rows=readPaid(await query(url,token) as Parameters<typeof readPaid>[0],d,now,recent);
      if(rows.length || recent.length)return {rows,recent,provider:"Realtime Trains"};
    }catch{console.warn("Realtime Trains unavailable for "+d.from)}
  }
  const url=new URL("https://api.traini.ac/v1/departures/"+d.from);
  url.search=new URLSearchParams({calling_at:d.to,from_time:londonTime.format(early)>londonTime.format(now)?"00:00":londonTime.format(early),limit:"12"}).toString();
  const rows=readPublic(await query(url) as Parameters<typeof readPublic>[0],d,now,recent);
  return {rows,recent,provider:"Trainiac"};
}

export async function getBoard(){
  const now=Date.now();
  if(!last||now-last.checked>=cacheFor){
    const token=process.env.RTT_TOKEN;
    const results=await Promise.allSettled(directions.map(d=>direction(d,now,token)));
    last={checked:now,providers:[...new Set(results.flatMap(r=>r.status==="fulfilled"?[r.value.provider]:[]))],
      recent:results.map(r=>r.status==="fulfilled"?r.value.recent:[]),
      tracks:results.map(r=>r.status==="fulfilled"?r.value.rows:null)};
    if(!last.providers.length)console.warn("Neither direction could be refreshed");
  }
  return last;
}
