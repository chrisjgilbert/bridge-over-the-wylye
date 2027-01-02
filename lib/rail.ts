// The first ticket always travels to the right in the chosen view.
export const directions = [
  { label: "Warminster", from: "WMN", to: "SAL", minutes: 7 },
  { label: "Salisbury", from: "SAL", to: "WMN", minutes: 14 }
] as const;
export type Direction = (typeof directions)[number];
// Looking downstream from the riverside, the Richmond bank is on the right.
export const richmondDirections = [
  {label:"Twickenham",from:"TWI",to:"RMD"},
  {label:"Richmond",from:"RMD",to:"TWI"}
] as const;
export const routes={wylye:directions,richmond:richmondDirections};
type ThamesDirection = (typeof richmondDirections)[number];
export type Crossing = {
  id: string;
  at: number;
  dest: string;
  operator: string;
  cargo?: "goods" | "stone" | "engineering";
  localTiming?: boolean;
  approachAt?: number;
  provisional?: boolean;
  asRequired?: boolean;
  coaches?: number;
  trainClass?: string;
  source: "forecast" | "timetable" | "demo";
};
export type Board = {
  checked: number;
  providers: string[];
  freight?: "detailed" | "recent" | "partial" | "offline";
  tracks: (Crossing[] | null)[];
};
export const minute = 60000;
// Two station requests per update. A continuously warm cache uses at most
// 864 scheduled station calls a day, leaving headroom for browsing dates.
export const boardCacheMs=(board:Board)=>board.freight==="detailed"?200_000:45_000;
export const freshBoard=(board:Board,now:number)=>
  Math.abs(now-board.checked)<(board.freight==="detailed"?5:3)*minute;

export function retainBoard(previous:Board|null,latest:Board|null,now:number){
  if(previous&&freshBoard(previous,now)&&(!latest||previous.checked>latest.checked))return previous;
  return latest&&freshBoard(latest,now)?latest:null;
}

// One direction at a time. Anchor to the first path so a chain of near
// neighbours cannot swallow a later train. Never combine movement reports.
export function timetableRows(track:Crossing[]){
  const plans=new Map<string,number>();
  const reports=track.filter(t=>t.cargo&&!t.provisional);
  const scheduled=track.filter(t=>t.cargo&&t.provisional&&!t.asRequired);
  const samePath=(r:Crossing,t:Crossing)=>r.dest===t.dest && Math.abs(r.at-t.at)<=2*minute &&
    (r.cargo==="stone")===(t.cargo==="stone") && dayKey(r.at)===dayKey(t.at);
  const priority=(t:Crossing)=>t.asRequired?-1:t.provisional && t.cargo==="engineering"?1:0;
  return [...track].sort((a,b)=>a.at-b.at || priority(b)-priority(a)).filter(t=>{
    if(!t.provisional || !t.cargo)return true;
    if(reports.some(r=>samePath(r,t)) || (t.asRequired&&scheduled.some(r=>samePath(r,t))))return false;
    // Amended engineering paths may be marked as generic freight.
    // A different load (e.g. stone) still has its own row.
    const key=[dayKey(t.at),t.cargo==="engineering"?"goods":t.cargo,t.dest].join("|");
    const first=plans.get(key);
    if(first!==undefined && t.at-first<=2*minute)return false;
    plans.set(key,t.at);
    return true;
  });
}
export const londonTime = new Intl.DateTimeFormat("en-GB", {
  timeZone:"Europe/London", hour:"2-digit", minute:"2-digit", hourCycle:"h23"
});
export const londonClock = new Intl.DateTimeFormat("en-GB", {
  timeZone:"Europe/London", hour:"2-digit", minute:"2-digit", second:"2-digit", hourCycle:"h23"
});
export const shortName = (s:string) => s.replace(/Portsmouth (?:Harbour|Hbr)/i,"Portsmouth Harbour").replace(/Westbury Down T\.?C\.?/gi,"Westbury Down Yard").replace(/\bMOD\b/gi,"MoD");

// A station timing is a proxy for this crossing, never a bridge sensor.
// Use the working times' usual 7 / 14 minute offsets. Modest running-time
// changes between stations are interpolated if there is a downstream estimate.
function crossing(direction:Direction, start:string, end?:string){
  const dep=Date.parse(start), arr=Date.parse(end || "");
  const duration=(arr-dep)/minute;
  const normal=direction.from==="WMN" ? 21 : 20;
  const ratio=duration>=16 && duration<=26 ? duration/normal : 1;
  return Math.round(dep+direction.minutes*minute*ratio);
}
type Reading = { scheduled:string; estimate?:{type:string; at?:string} };
type Departure = {
  train: {uid?:string; headcode?:string; operator?:{name:string; code:string}};
  departs: Reading; advertised?:boolean; service_class:string;
  station:{crs:string}; destination:{name:string}; coaches?:number;
  calling_points:{station:{crs:string};time:Reading}[];
};
type Reply = {type:string; data:Departure[]; generated_at:string; live_data?:{type:string}};
function usable(t?:Reading) {
  return !!t && !["cancelled","delayed_no_estimate"].includes(t.estimate?.type||"");
}
function operator(code?:string, name?:string){
  return code==="GW"||name==="Great Western Railway" ? "GWR" : name || code || "Passenger";
}
function tidy(items:Crossing[],now:number,until=now+1440*minute){
  const seen=new Set<string>();
  return items.filter(s=>s.at>=now-hold(s) && s.at<until && s.dest)
    .sort((a,b)=>a.at-b.at)
    .filter(s=>{if(seen.has(s.id))return false; seen.add(s.id);return true;});
}
// RDG1 mileages in chains from Waterloo (80 per mile). The river span
// starts at 10m22ch, so use about 10m24ch for the middle of the bridge.
// https://www.railwaycodes.org.uk/elrs/_mileages/r/rdg1.shtm
const rdg={RMD:9*80+57,bridge:10*80+24,SMG:10*80+66,TWI:11*80+22};

function thamesPass(service:Departure,d:ThamesDirection,stop:number,healthy:boolean){
  // Reject unrelated routes. Only St Margarets can intervene, and a
  // non-stopping service must still be counted. Waterloo can be either way.
  const calls=service.calling_points;
  if(stop>1 || (stop===1 && calls[0]?.station?.crs!=="SMG"))return;
  if(stop===1 && !calls[0].time)return;
  const middle=stop===1 && calls[0].time.estimate?.type!=="cancelled" ? calls[0].time : undefined;
  const east=d.from==="TWI";
  const first=east&&middle?middle:service.departs;
  const last=!east&&middle?middle:calls[stop].time;
  if(!usable(first)||!usable(last)||last.estimate?.type==="actual")return;
  const start=Date.parse(first.scheduled),end=Date.parse(last.scheduled);
  if(!(end>start && end-start<=12*minute))return;
  const live=(r:Reading)=>healthy && r.estimate?.at ? Date.parse(r.estimate.at) : NaN;
  const from=live(first),to=live(last),origin=live(service.departs);
  // If only one side reports a delay, carry it over the short section.
  // The next station's forecast can lag an actual departure by one update.
  const delay=Number.isFinite(origin)?origin-Date.parse(service.departs.scheduled):
    Number.isFinite(to)?to-end:0;
  const depart=Number.isFinite(from)?from:start+delay;
  const arrive=Number.isFinite(to)&&to>depart?to:end+(depart-start);
  const farBank=middle?rdg.SMG:rdg.TWI;
  const fraction=(rdg.bridge-rdg.RMD)/(farBank-rdg.RMD);
  const at=depart+(arrive-depart)*(east?1-fraction:fraction);
  // Preserve the crossing instant for the animation and ticket expiry.
  // The app still shows only the local clock minute on both boards.
  return {at:Math.round(at),forecast:[from,to,origin].some(Number.isFinite)};
}

export function readPublic(reply:Reply, d:Direction|ThamesDirection, now:number) {
  if(reply.type!=="ok"||!Array.isArray(reply.data)||!(Math.abs(now-Date.parse(reply.generated_at))<4*minute))
    throw new Error("No recent timetable");
  const healthy=reply.live_data?.type==="arriving";
  const items:Crossing[]=[];
  for(const service of reply.data){
    if(service.advertised===false||service.service_class!=="passenger"||!usable(service.departs)||service.station?.crs!==d.from)continue;
    const stop=service.calling_points?.findIndex(p=>p?.station?.crs===d.to);
    const call=service.calling_points?.[stop];
    if(!call||!usable(call.time))continue;
    const dep=service.departs, arrival=call.time;
    if(arrival.estimate?.type==="actual")continue;
    if(!service.train || !service.destination?.name)continue;
    const src=service.train.operator;
    const pass="minutes" in d
      ? {at:crossing(d,dep.estimate?.at||dep.scheduled, dep.estimate?.at?arrival.estimate?.at:arrival.scheduled),forecast:healthy&&!!dep.estimate?.at}
      : thamesPass(service,d,stop,healthy);
    if(!pass)continue;
    let dest=service.destination?.name;
    if(dest==="London Waterloo" && d.from==="RMD"){
      const via=service.calling_points.find(p=>p?.station?.crs==="KNG"||p?.station?.crs==="HOU");
      if(via)dest+=via.station.crs==="KNG"?" via Kingston":" via Hounslow";
    }
    items.push({
      id:(service.train.uid||service.train.headcode||"")+dep.scheduled,
      dest, operator:operator(src?.code,src?.name),
      ...(d.from==="TWI" || d.from==="RMD"?{approachAt:Date.parse(healthy&&dep.estimate?.at||dep.scheduled)}:{}),
      at:pass.at, source:pass.forecast?"forecast":"timetable",
      coaches:service.coaches&&service.coaches>0?service.coaches:undefined
    });
  }
  return tidy(items,now);
}

export const hold=(t:Crossing)=>t.provisional?0:t.cargo?13000:6500;

// One ticket per direction. A report takes priority over a speculative path
// in the same display minute. Never announce an unreported train as passing.
export function nextTicket(track:Crossing[]|null,now:number){
  if(!track)return null;
  // Optional paths stay in the diary until the approach station reports a pass.
  const eligible=(t:Crossing)=>!(t.asRequired&&t.provisional) && t.at+hold(t)>now;
  const first=track.find(eligible);
  if(!first?.provisional)return first;
  const slot=track.filter(t=>Math.floor(t.at/minute)===Math.floor(first.at/minute)&&eligible(t));
  const confirmed=slot.find(t=>!t.provisional);
  if(confirmed)return confirmed;
  const destinations=[...new Set(slot.map(t=>t.dest))];
  return destinations.length===1?first:{...first,dest:destinations.join(" or ")};
}
const localDate=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/London"});
export const dayKey=(ts:number)=>localDate.format(ts);
export const plusDays=(date:string,n:number)=>new Date(Date.parse(date+"T12:00Z")+n*86400000).toISOString().slice(0,10);
export const midnight=(day:string)=>{
  const utc=Date.parse(day+"T00:00Z");
  return utc-(londonTime.format(utc)==="01:00"?60*minute:0);
};

// Exclude empty coaching stock, light engines and engineering moves like 6Q.
const freightCode=(code="")=>/^[4678][A-PR-Z][0-9]{2}$/.test(code);
// DH (civil engineer) schedules verified for this route. Other yard traffic
// stays unclassified, including unrelated trains with similar headcodes.
const engineerPaths=new Set([
  "H18444","H19067","H19071","H19074","H19110","H19111","H19113","H19114",
  "H19128","H19129","H19134","H19170","H19171","H19175","H19176"
]);
function goods(id:string,at:number,dest:string,origin:string,reported:boolean):Crossing{
  const yards=[origin,dest];
  const engineering=yards.some(y=>/^Eastleigh East Yard$/i.test(y)) &&
    yards.some(y=>/^Westbury Down T\.?C\.?$/i.test(y)) &&
    engineerPaths.has(id.split(":")[1]);
  const stone=/whatley|merehead|aggregate|hanson|foster yeoman/i.test(origin+" "+dest);
  const container=/southampton (?:m\.?c\.?t\.?|maritime)|london gateway|wentloog freightliner/i.test(origin+" "+dest);
  return {id,at,dest:dest.replace(/\s*\(?(?:flhh|fhh|gbrf|dbs)\)?$/i,"").trim(),
    operator:engineering?"Engineering train":stone?"Stone train":container?"Container train":"Goods train",
    cargo:engineering?"engineering":stone?"stone":"goods",
    source:reported?"forecast":"timetable",provisional:!reported};
}

type Movement={train:{id:string;headcode:string};location:{crs?:string};event:string;time:Reading;off_route:boolean};
type Activity={type:string;generated_at:string;live_data?:{type:string};data:Movement[]};
type Run={type:string;data:{train:{id:string};origin?:{name:string};destination?:{name:string};
  progress:{type:string;last_report?:{off_route?:boolean;location?:{name?:string;crs?:string}}}}[]};
const freightMinutes=(d:Direction)=>d.from==="WMN"?9:18;

export function candidates(reply:Activity,d:Direction,now:number){
  if(reply.type!=="ok" || reply.live_data?.type!=="arriving" || !Array.isArray(reply.data) ||
     !(Math.abs(now-Date.parse(reply.generated_at))<4*minute))throw new Error("No fresh movement reports");
  return reply.data.filter(m=>{
    const age=now-Date.parse(m.time?.estimate?.at||"");
    return m.location?.crs===d.from && m.event==="departure" && !m.off_route &&
      m.time?.estimate?.type==="actual" && age>=0 && age<=freightMinutes(d)*minute+13000 &&
      m.train?.id && freightCode(m.train.headcode);
  }).slice(0,3);
}

// Require an actual departure and known end points on opposite sides.
export function recentGoods(m:Movement,run:Run,d:Direction){
  const train=run.type==="ok" && run.data?.find(t=>t.train.id===m.train.id);
  if(!train || train.progress.type!=="running" || train.progress.last_report?.off_route)return;
  const origin=train.origin?.name||"",dest=train.destination?.name||"";
  const [west,east]=d.from==="WMN"?[origin,dest]:[dest,origin];
  if(!/^(westbury|whatley|merehead|frome|fairwood)/i.test(west) ||
     !/^(eastleigh|fareham|salisbury|botley|southampton|ardingly|portsmouth|chichester|romsey)/i.test(east))return;
  const last=train.progress.last_report?.location;
  if(last?.crs===d.to || (d.from==="WMN"?/wishford|wilton|wylye/i:/upton lovell|warminster/i).test(last?.name||""))return;
  return goods(m.train.id,Date.parse(m.time.estimate!.at!)+freightMinutes(d)*minute,dest,origin,true);
}

type Allocation={allocationIndex?:number;leadingClass?:string;passengerVehicles?:number;
  allocationItems?:{stockType?:string;identity?:string;identitySuppressed?:boolean}[]};
type Timing={scheduleInternal?:string;scheduleAdvertised?:string;realtimeActual?:string;realtimeForecast?:string;isCancelled?:boolean};
export type RttReply = { systemStatus?:{rttCore?:string}; services: {
  scheduleMetadata:{uniqueIdentity:string;trainReportingIdentity?:string;stpIndicator?:string;runsAsRequired?:boolean;operator?:{code:string;name:string};modeType:string;inPassengerService?:boolean;allocations?:Allocation[]|Record<string,Allocation>};
  temporalData:{displayAs?:string;departure?:Timing;arrival?:Timing;pass?:Timing};
  origin?:{location:{description:string}}[];
  destination:{location:{description:string}}[];
  locationMetadata?:{allocationIndex?:number;numberOfVehicles?:number}
}[] };
const planned=(t?:Timing)=>Date.parse(t?.scheduleInternal||t?.scheduleAdvertised||"");
function excluded(s:RttReply["services"][number]){
  return s.scheduleMetadata?.modeType!=="TRAIN" ||
    ["CAN","VCN"].includes(s.scheduleMetadata.stpIndicator||"") ||
    ["CANCELLED","DIVERTED"].includes(s.temporalData?.displayAs||"");
}

// Only cache the working timetable. A cached pass is never a movement report.
export function passTimes(reply:RttReply){
  const times=new Map<string,number>();
  for(const s of reply.services){
    const pass=s.temporalData?.pass;
    if(pass && !pass.isCancelled && !excluded(s) && Number.isFinite(planned(pass)))
      times.set(s.scheduleMetadata.uniqueIdentity,planned(pass));
  }
  return times;
}
export type LocalTimes={upton:Map<string,number>;wylye:Map<string,number>};
function bridgeTime(local:LocalTimes|undefined,id:string,d:Direction,dep:Timing,arr?:Timing,time?:string){
  const upton=local?.upton.get(id),wylye=local?.wylye.get(id);
  if(upton===undefined || wylye===undefined)return;
  const [first,last]=d.from==="WMN"?[upton,wylye]:[wylye,upton];
  const delay=time?Date.parse(time)-planned(dep):0;
  if(!(planned(dep)<first && first<last && last<planned(arr)) ||
    last-first>20*minute || !Number.isFinite(delay))return;
  // SAL line mileages in yards: 119m70ch, 121m566yd (bridge), 124m40ch.
  return Math.round(upton+(wylye-upton)*2546/8140+delay);
}

// Join both station boards by dated service identity, including non-stop passes.
export function readPaid(reply:RttReply,d:Direction,now:number,other?:RttReply,until?:number,local?:LocalTimes){
  if(!Array.isArray(reply.services))throw new Error("No service list");
  const ends=new Map(other?.services.map(s=>[s.scheduleMetadata.uniqueIdentity,s]));
  const items:Crossing[]=[];
  for(const s of reply.services){
    const meta=s.scheduleMetadata, times=s.temporalData, dep=times?.pass||times?.departure;
    if(!dep||dep.isCancelled||times.displayAs==="TERMINATES"||excluded(s)||!meta.uniqueIdentity)continue;
    const end=ends.get(meta.uniqueIdentity);
    const arr=end?.temporalData.pass||end?.temporalData.arrival;
    if(other && (!end || excluded(end) || !arr || arr.isCancelled || arr.realtimeActual ||
      !(planned(arr)>planned(dep) && planned(arr)-planned(dep)<90*minute)))continue;
    const live=reply.systemStatus?.rttCore!=="SCHEDULE_ONLY";
    const time=live?(dep.realtimeActual||dep.realtimeForecast):undefined;
    const dest=s.destination?.map(x=>x.location?.description).filter(Boolean).join(" & ");
    if(!dest)continue;
    const nearby=bridgeTime(local,meta.uniqueIdentity,d,dep,arr,time);
    if(meta.inPassengerService===false){
      if(!arr || !freightCode(meta.trainReportingIdentity))continue;
      const span=planned(arr)-planned(dep);
      const offset=span>=16*minute && span<=45*minute ? span*(d.from==="WMN" ? .34 : .66) : freightMinutes(d)*minute;
      const at=nearby??((time?Date.parse(time):planned(dep))+Math.round(offset));
      const reported=!!(live&&dep.realtimeActual);
      items.push({...goods(meta.uniqueIdentity,at,dest,s.origin?.[0]?.location?.description||"",reported),
        asRequired:!reported && meta.runsAsRequired===true,localTiming:nearby!==undefined});
      continue;
    }
    if(meta.inPassengerService!==true && (times.pass||meta.trainReportingIdentity))continue;
    const allocs=Object.values(meta.allocations||{});
    const alloc=allocs.find(a=>a?.allocationIndex!=null&&a.allocationIndex===s.locationMetadata?.allocationIndex)
      || (allocs.length===1?allocs[0]:undefined);
    const unit=alloc?.allocationItems?.find(i=>i.stockType==="UNIT"&&!i.identitySuppressed&&/^\d{6}$/.test(String(i.identity)));
    const cls=String(alloc?.leadingClass||String(unit?.identity||"").slice(0,3));
    items.push({
      id:meta.uniqueIdentity, dest, operator:operator(meta.operator?.code,meta.operator?.name),
      localTiming:nearby!==undefined,
      at:nearby??crossing(d,time||dep.scheduleInternal||dep.scheduleAdvertised||"",time?arr?.realtimeForecast:arr?.scheduleInternal),
      source:time&&reply.systemStatus?.rttCore!=="SCHEDULE_ONLY"?"forecast":"timetable",
      coaches:s.locationMetadata?.numberOfVehicles||alloc?.passengerVehicles||undefined,
      trainClass:/^\d{2,3}$/.test(cls)?cls:undefined
    });
  }
  // Group before expiry so an alternative does not start a second countdown.
  return tidy(timetableRows(items),now,until);
}

export function example(now:number,epoch:number) {
  const cycle=155000;
  const sample=(i:number,k:number):Crossing=>{
    const at=epoch+(i?83000:28000)+k*cycle;
    const r= k%3;
    return {id:"example-"+at,at,operator:"GWR",
      dest:i?["Cardiff Central","Bristol Temple Meads","Westbury"][r]:["Portsmouth Harbour","Salisbury","Southampton Central"][r],
      source:"demo",trainClass:i?"158":"166",coaches:i?2:3};
  };
  return directions.map((_,i)=>{
    const first=Math.max(0,Math.ceil((now-epoch-(i?83000:28000)-6500)/cycle));
    return [sample(i,first),sample(i,first+1)];
  });
}

// UK clock changes occur before 08:00. Count back from the following
// midnight so the walk stays at 08:00–18:00 on both clock-change Sundays.
export function walk(rows:{at:number;cargo?:string;provisional?:boolean}[],now:number,day:string){
  const nextDay=midnight(plusDays(day,1));
  const earliest=Math.max(nextDay-16*60*minute,Math.ceil(now/minute)*minute);
  const closing=nextDay-6*60*minute;
  const duration=15*minute;
  const trains=rows.filter(t=>!t.provisional && t.at>=earliest && t.at<=closing)
    .sort((a,b)=>a.at-b.at);
  let best,first=0,last=0,goods=0;
  // Consider every minute, including windows that cross a quarter-hour.
  // The first maximum wins. Each train contributes exactly one.
  for(let start=earliest;start+duration<=closing;start+=minute){
    const end=start+duration;
    while(last<trains.length && trains[last].at<=end){
      if(trains[last++].cargo)goods++;
    }
    while(first<last && trains[first].at<start){
      if(trains[first++].cargo)goods--;
    }
    const count=last-first;
    if(count>(best?.count??1)){
      // The window ranks clusters. Only the trains themselves set the displayed times.
      best={start:trains[first].at,end:trains[last-1].at,count,goods};
    }
  }
  return best;
}
