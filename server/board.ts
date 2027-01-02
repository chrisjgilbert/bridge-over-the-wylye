import {candidates, recentGoods, dayKey, midnight, plusDays, passTimes, type LocalTimes, type RttReply} from "../lib/rail";
import {boardCacheMs, directions, richmondDirections, londonTime, minute, hold, readPaid, readPublic, type Board, type Direction} from "../lib/rail";

import {RailQuota} from "./quota";

const quota=new RailQuota();
let last: Board|undefined;
const pauseUntil=new Map<string,number>();
async function query(url:URL,token?:string) {
  if((pauseUntil.get(url.host)||0)>Date.now())throw new Error("Backoff");
  const response=await fetch(url,{
    headers:{Accept:"application/json","User-Agent":"WylyeBridge/1.0 (personal rail board)",
      ...(token?{Authorization:"Bearer "+token}:{})},
    signal:AbortSignal.timeout(4800),redirect:"error"
  });
  if(url.hostname==="data.rtt.io" && url.pathname==="/gb-nr/location"){
    const counts=quota.observe(response.headers,Date.now());
    console.log("RTT remaining: "+(counts||"headers unavailable")+" (HTTP "+response.status+")");
  }
  if(!response.ok){
    const delay=Number(response.headers.get("Retry-After"));
    if(delay>0||response.status===429)pauseUntil.set(url.host,Date.now()+Math.max(45000,(delay||60)*1000));
    throw new Error("Rail service unavailable");
  }
  return response.status===204?{services:[]}:response.json();
}
async function movements(d:Direction,now:number){
  const url=new URL("https://api.traini.ac/v1/stations/"+d.from+"/activity?limit=50");
  const events=candidates(await query(url) as Parameters<typeof candidates>[0],d,now);
  const rows=await Promise.all(events.map(async m=>{
    const train=new URL("https://api.traini.ac/v1/train");
    train.searchParams.set("train_id",m.train.id);
    return recentGoods(m,await query(train) as Parameters<typeof recentGoods>[1],d);
  }));
  return rows.filter(t=>t!==undefined);
}
// Keep London's more frequent updates entirely outside the paid timetable
// path and its caches. A partial outage must not hide the other direction.
let london:Board|undefined;
export const richmondCacheMs=30000;
export async function getRichmondBoard():Promise<Board>{
  const now=Date.now();
  if(london && now-london.checked<richmondCacheMs)return london;
  const early=now-10*minute;
  const today=dayKey(now);
  const tracks=await Promise.all(richmondDirections.map(async (d,i)=>{
    async function page(from_time:string){
      const url=new URL("https://api.traini.ac/v1/departures/"+d.from);
      url.search=new URLSearchParams({calling_at:d.to,from_time,limit:"100"}).toString();
      const reply=await query(url) as Parameters<typeof readPublic>[0];
      return {rows:readPublic(reply,d,now),full:reply.data.length>=100};
    }
    try{
      const start=dayKey(early)===today?londonTime.format(early):"00:00";
      const {rows,full}=await page(start);
      const last=rows.at(-1);
      // A busy day can exceed the provider's per-board limit. Overlap the
      // requests to avoid missing two trains sharing the same departure time.
      if(full && last && dayKey(last.at)===today){
        const cursor=londonTime.format(last.at-15*minute);
        if(cursor>start){
          try{
            const extra=await page(cursor);
            const ids=new Set(rows.map(row=>row.id));
            rows.push(...extra.rows.filter(row=>!ids.has(row.id)));
          }catch{console.warn("Later Richmond services unavailable from "+d.from)}
        }
      }
      // From-time is a clock without a date. At midnight finish the
      // journeys we just saw leave the station before the day changed.
      if(dayKey(early)!==today && london && now-london.checked<3*minute){
        const cutoff=midnight(today);
        for(const train of london.tracks[i]||[]){
          if(train.at>=now-hold(train) && train.at<cutoff+6*minute &&
            (train.approachAt??Infinity)<cutoff && !rows.some(r=>r.id===train.id))rows.push(train);
        }
      }
      return rows.sort((a,b)=>a.at-b.at);
    }catch{
      console.warn("Richmond departures unavailable from "+d.from);
      return null;
    }
  }));
  if(tracks.every(t=>t===null))throw new Error("Richmond board unavailable");
  const board={checked:now,providers:["Trainiac"],tracks};
  if(now>(london?.checked??0))london=board;
  return board;
}

async function publicBoard(now:number):Promise<Board>{
  const early=now-25*minute;
  const results=await Promise.all(directions.map(async d=>{
    const url=new URL("https://api.traini.ac/v1/departures/"+d.from);
    url.search=new URLSearchParams({calling_at:d.to,from_time:dayKey(early)===dayKey(now)?londonTime.format(early):"00:00",limit:"60"}).toString();
    const [passengers,goods]=await Promise.allSettled([
      query(url).then(data=>readPublic(data as Parameters<typeof readPublic>[0],d,now)),
      movements(d,now)
    ]);
    const freight=goods.status==="fulfilled"?goods.value:[];
    const track=passengers.status==="fulfilled"?[...passengers.value,...freight].sort((a,b)=>a.at-b.at):null;
    return {track,available:!!track&&goods.status==="fulfilled"};
  }));
  const available=results.filter(r=>r.available).length;
  return {checked:now,providers:results.some(r=>r.track)?["Trainiac"]:[],
    freight:available===2?"recent":available?"partial":"offline",tracks:results.map(r=>r.track)};
}
let session:{token:string;expires:number}|undefined;
async function access(){
  const {RTT_TOKEN,RTT_REFRESH_TOKEN}=process.env as {RTT_TOKEN?:string;RTT_REFRESH_TOKEN?:string};
  if(!RTT_REFRESH_TOKEN)return RTT_TOKEN;
  if(session && session.expires>Date.now()+60000)return session.token;
  const data=await query(new URL("https://data.rtt.io/api/get_access_token"),RTT_REFRESH_TOKEN) as {token:string;validUntil:string};
  session={token:data.token,expires:Date.parse(data.validUntil)};
  return session.token;
}


async function location(code:string,start:number,minutes:number,token:string,now:number){
  const url=new URL("https://data.rtt.io/gb-nr/location");
  url.search=new URLSearchParams({code,detailed:"true",timeFrom:new Date(start).toISOString(),
    timeWindow:String(minutes)}).toString();
  quota.record(now);
  return await query(url,token) as RttReply;
}

const schedules=new Map<string,{until:number;times?:LocalTimes}>();
async function localSchedule(now:number,token:string,date?:string){
  const key=date??"current";
  for(const [k,c] of schedules)if(c.until<=now)schedules.delete(k);
  if(schedules.has(key))return schedules.get(key)?.times;
  // Station requests have priority, including a live refresh while browsing.
  // An already warm board will not need another pair within this minute.
  // This allows a cold visit followed immediately by Tomorrow (4 + 6).
  const needsLive=!!date && (!last || now+minute>=last.checked+boardCacheMs(last));
  if(!quota.allows(2,date?"calendar":"local",now,needsLive))return;
  const start=date?midnight(date):now-40*minute;
  try{
    const [upton,wylye]=await Promise.all(["UPTNLOV","WYLYAHB"].map(async code=>
      passTimes(await location(code,start,1439,token,now))));
    const times={upton,wylye};
    schedules.set(key,{until:now+60*minute,times});
    return times;
  }catch{
    schedules.set(key,{until:now+15*minute});
    console.warn("Local passes unavailable, using station times");
  }
}
async function detailed(now:number,token:string,date?:string):Promise<Board>{
  const start=date?midnight(date)-40*minute:now-40*minute;
  const end=date?midnight(plusDays(date,1))+40*minute:start+1439*minute;
  const times=[start];
  if(end-start>1439*minute)times.push(start+1438*minute);
  if(!quota.allows(2*times.length,date?"calendar":"live",now,!!date)){
    console.warn("RTT budget reserved, skipping "+(date?"calendar":"live")+" requests");
    throw new Error("Limited timetable capacity");
  }
  const main=Promise.all(directions.map(async d=>{
    const chunks=await Promise.all(times.map(time=>location(d.from,time,
      Math.min(1439,Math.ceil((end-time)/minute)),token,now)));
    return {...chunks[0],services:chunks.flatMap(c=>c.services)};
  }));
  const [boards,local]=await Promise.all([main,localSchedule(now,token,date)]);
  // The station lookups include a buffer across midnight. Return only
  // crossings on the requested London date, even around the clock changes.
  const tracks=directions.map((d,i)=>{
    const rows=readPaid(boards[i],d,date?start:now,boards[1-i],end,local);
    return date?rows.filter(t=>dayKey(t.at)===date):rows;
  });
  if(local){
    const trains=tracks.flat();
    const coverage=(isGoods:boolean)=>{
      const group=trains.filter(t=>!!t.cargo===isGoods);
      return group.filter(t=>t.localTiming).length+"/"+group.length;
    };
    console.log("Local timings: passengers "+coverage(false)+", freight "+coverage(true)+
      ", engineering "+trains.filter(t=>t.cargo==="engineering").length);
  }
  return {checked:now,providers:["Realtime Trains"],freight:"detailed",tracks};
}
const dates=new Map<string,Board>();
async function refresh(now:number,date?:string){
  let board:Board|undefined;
  try{
    const token=await access();
    if(token)board=await detailed(now,token,date);
  }catch{console.warn("Detailed timetable unavailable")}
  if(date){
    if(!board)throw new Error("Date unavailable");
    if(now>(dates.get(date)?.checked??0))dates.set(date,board);
  }else{
    board??=await publicBoard(now);
    if(board.providers.length && now>(last?.checked??0))last=board;
  }
  return board;
}
export async function getBoard(date?:string){
  const now=Date.now();
  for(const [key,b] of dates)if(now-b.checked>=30*minute)dates.delete(key);
  if(date && dates.has(date))return dates.get(date)!;
  if(!date && last && now-last.checked<boardCacheMs(last))return last;
  // In-flight fetches belong to one Worker request. A disconnected
  // visitor must never leave another visitor waiting on that request.
  return refresh(now,date);
}
