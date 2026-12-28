// Directions are always ordered Warminster -> Salisbury, Salisbury -> Warminster.
export const directions = [
  { label: "Warminster", from: "WMN", to: "SAL", minutes: 7 },
  { label: "Salisbury", from: "SAL", to: "WMN", minutes: 14 }
] as const;
export type Direction = (typeof directions)[number];
export type Crossing = {
  id: string;
  at: number;
  dest: string;
  operator: string;
  coaches?: number;
  trainClass?: string;
  source: "forecast" | "timetable" | "demo";
};
export type Board = {
  checked: number;
  providers: string[];
  tracks: (Crossing[] | null)[];
  recent?: Crossing[][];
};
export const minute = 60000;
export const londonTime = new Intl.DateTimeFormat("en-GB", {
  timeZone:"Europe/London", hour:"2-digit", minute:"2-digit", hourCycle:"h23"
});
export const londonClock = new Intl.DateTimeFormat("en-GB", {
  timeZone:"Europe/London", hour:"2-digit", minute:"2-digit", second:"2-digit", hourCycle:"h23"
});
export const shortName = (s:string) => s.replace(/Portsmouth (?:Harbour|Hbr)/i,"Portsmouth Harbour").replace("Bristol Temple Meads","Bristol Temple Meads");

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
function tidy(items:Crossing[],now:number,recent?:Crossing[]){
  if(recent)recent.push(...items.filter(t=>t.dest && t.at<now-6500 && t.at>=now-20*minute));
  const seen=new Set<string>();
  return items.filter(s=>s.at>=now-6500 && s.at<now+24*60*minute && s.dest)
    .sort((a,b)=>a.at-b.at)
    .filter(s=>{if(seen.has(s.id))return false; seen.add(s.id);return true;}).slice(0,6);
}
export function readPublic(reply:Reply, d:Direction, now:number,recent?:Crossing[]) {
  if(reply.type!=="ok"||!Array.isArray(reply.data)||!(Math.abs(now-Date.parse(reply.generated_at))<4*minute))
    throw new Error("No recent timetable");
  const healthy=reply.live_data?.type==="arriving";
  const items:Crossing[]=[];
  for(const service of reply.data){
    if(service.advertised===false||service.service_class!=="passenger"||!usable(service.departs)||service.station?.crs!==d.from)continue;
    const call=service.calling_points?.find(p=>p.station?.crs===d.to);
    if(!call||!usable(call.time))continue;
    const dep=service.departs, arrival=call.time;
    const at=crossing(d,dep.estimate?.at||dep.scheduled, dep.estimate?.at?arrival.estimate?.at:arrival.scheduled);
    if(arrival.estimate?.type==="actual" && (!recent || at>=now-6500))continue;
    const src=service.train.operator;
    items.push({
      id:(service.train.uid||service.train.headcode||"")+dep.scheduled,
      dest:service.destination?.name, operator:operator(src?.code,src?.name),
      at,
      source:healthy&&dep.estimate?.at?"forecast":"timetable",
      coaches:service.coaches&&service.coaches>0?service.coaches:undefined
    });
  }
  return tidy(items,now,recent);
}

// Realtime Trains NG optional detailed entitlements. Only expose the relevant
// passenger information, and only use an allocation valid at this location.
type Allocation={allocationIndex?:number;leadingClass?:string;passengerVehicles?:number;
  allocationItems?:{stockType?:string;identity?:string;identitySuppressed?:boolean}[]};
type RttReply = { systemStatus?:{rttCore?:string}; services: {
  scheduleMetadata:{uniqueIdentity:string;operator?:{code:string;name:string};modeType:string;inPassengerService?:boolean;allocations?:Allocation[]|Record<string,Allocation>};
  temporalData:{displayAs?:string;departure?:{scheduleInternal?:string;scheduleAdvertised?:string;realtimeActual?:string;realtimeForecast?:string;isCancelled?:boolean}};
  destination:{location:{description:string}}[];
  locationMetadata?:{allocationIndex?:number;numberOfVehicles?:number}
}[] };
export function readPaid(reply:RttReply,d:Direction,now:number,recent?:Crossing[]){
  if(!Array.isArray(reply.services))throw new Error("No service list");
  const items:Crossing[]=[];
  for(const s of reply.services){
    const meta=s.scheduleMetadata, times=s.temporalData, dep=times?.departure;
    if(!dep||dep.isCancelled||["CANCELLED","DIVERTED","TERMINATES"].includes(times.displayAs||"")||
      meta?.modeType!=="TRAIN"||meta.inPassengerService===false)continue;
    const allocs=Object.values(meta.allocations||{});
    const alloc=allocs.find(a=>a?.allocationIndex!=null&&a.allocationIndex===s.locationMetadata?.allocationIndex)
      || (allocs.length===1?allocs[0]:undefined);
    const unit=alloc?.allocationItems?.find(i=>i.stockType==="UNIT"&&!i.identitySuppressed&&/^\d{6}$/.test(String(i.identity)));
    const cls=String(alloc?.leadingClass||String(unit?.identity||"").slice(0,3));
    const time=dep.realtimeActual||dep.realtimeForecast;
    const dest=s.destination?.map(x=>x.location?.description).filter(Boolean).join(" & ");
    items.push({
      id:meta.uniqueIdentity, dest, operator:operator(meta.operator?.code,meta.operator?.name),
      at:crossing(d,time||dep.scheduleInternal||dep.scheduleAdvertised||""),
      source:time&&reply.systemStatus?.rttCore!=="SCHEDULE_ONLY"?"forecast":"timetable",
      coaches:s.locationMetadata?.numberOfVehicles||alloc?.passengerVehicles||undefined,
      trainClass:/^\d{2,3}$/.test(cls)?cls:undefined
    });
  }
  return tidy(items,now,recent);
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
