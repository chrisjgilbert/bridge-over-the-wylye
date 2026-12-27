export const dynamic = "force-dynamic";
import {directions, londonTime, minute, readPaid, readPublic, type Board, type Direction} from "../../../lib/rail";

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
  const early=now-25*minute;
  if(token){
    const url=new URL("https://data.rtt.io/rtt/location");
    url.search=new URLSearchParams({code:"gb-nr:"+d.from,filterTo:"gb-nr:"+d.to,
      detailed:"true",timeFrom:new Date(early).toISOString(),timeWindow:"240"}).toString();
    try{
      const rows=readPaid(await query(url,token) as Parameters<typeof readPaid>[0],d,now);
      if(rows.length)return {rows,provider:"Realtime Trains"};
    }catch{console.warn("Realtime Trains unavailable for "+d.from)}
  }
  const url=new URL("https://api.traini.ac/v1/departures/"+d.from);
  url.search=new URLSearchParams({calling_at:d.to,from_time:londonTime.format(early),limit:"12"}).toString();
  const rows=readPublic(await query(url) as Parameters<typeof readPublic>[0],d,now);
  return {rows,provider:"Trainiac"};
}

export async function GET(){
  const now=Date.now();
  if(!last||now-last.checked>=cacheFor){
    const token=process.env.RTT_TOKEN;
    const results=await Promise.allSettled(directions.map(d=>direction(d,now,token)));
    last={checked:now,providers:[...new Set(results.flatMap(r=>r.status==="fulfilled"?[r.value.provider]:[]))],
      tracks:results.map(r=>r.status==="fulfilled"?r.value.rows:null)};
    if(!last.providers.length)console.warn("Neither direction could be refreshed");
  }
  return Response.json(last,{headers:{"Cache-Control":"private, max-age=10"}});
}
