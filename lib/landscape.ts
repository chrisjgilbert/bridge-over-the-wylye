// Seasons follow local meteorological months, even for visitors in another time zone.
const month = new Intl.DateTimeFormat("en-GB", {timeZone: "Europe/London", month:"numeric"});
export const seasons = ["winter","spring","summer","autumn"] as const;
export const skies = ["clear","cloud","mist","rain","storm","snow"] as const;
export const periods = ["morning","afternoon","evening","night"] as const;
export type Period = typeof periods[number];
export type Season = typeof seasons[number];
export type Sky = typeof skies[number];
export type Weather = { sky:Sky; at:number; night:boolean; provider:"Open-Meteo"|"MET Norway" };
export type Setting = { season:Season; sky:Sky; period:Period };
export type Landscape = Setting & { christmasEve?:boolean; night:boolean; preview:boolean; report:Weather["provider"]|null };
export const labels: Record<Sky,string> = {
  clear:"Sunny", cloud:"Overcast", mist:"Misty", rain:"Rainy", storm:"Stormy", snow:"Snowy"
};
export function localSeason(now:number):Season {
  return seasons[Math.floor(Number(month.format(now))%12/3)];
}

export function skyFor(code:unknown):Sky|null {
  if (typeof code!=="number") return null;
  if ([0,1,2].includes(code)) return "clear";
  if (code===3) return "cloud";
  if ([45,48].includes(code)) return "mist";
  if ([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code)) return "rain";
  if ([71,73,75,77,85,86].includes(code)) return "snow";
  if ([95,96,97,99].includes(code)) return "storm";
  return null;
}
export function recent(at:number,now:number){
  return Number.isFinite(at) && now-at < 60*60000 && at-now < 16*60000;
}
export function reportFrom(data:{current?:{weather_code?:number;time?:number;is_day?:number}},now:number):Weather|null {
  const c=data?.current;
  const sky=skyFor(c?.weather_code);
  if(!sky || typeof c?.time!=="number" || (c.is_day!==0 && c.is_day!==1)) return null;
  const at=c.time*1000;
  return recent(at,now)?{sky,at,night:c.is_day===0,provider:"Open-Meteo"}:null;
}
// Sunlight and weather use the bridge's coordinates, never the visitor's.
export const locations={
  wylye:{latitude:51.1528,longitude:-2.0533,path:"/",place:"Sherrington",region:"Wiltshire",river:"River Wylye"},
  richmond:{latitude:51.46,longitude:-.3136,path:"/richmond",place:"Richmond",region:"London",river:"River Thames"}
} as const;
export type Bridge = keyof typeof locations;
export function bridgeQuery(bridge:Bridge){
  return bridge==="wylye"?"":"?bridge="+bridge;
}
// Estimate the two horizon crossings in UTC. The equation of
// time and solar declination follow NOAA's General Solar Position Calculations.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
const degree=Math.PI/180;
const localHour=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",hourCycle:"h23",hour:"2-digit"});
export function daylight(now:number,bridge:Bridge="wylye"){
  const latitude=locations[bridge].latitude*degree,longitude=locations[bridge].longitude;
  const today=new Date(now);
  const year=today.getUTCFullYear();
  const midnight=Date.UTC(year,today.getUTCMonth(),today.getUTCDate());
  const start=Date.UTC(year,0,1);
  const angle=2*Math.PI*(midnight-start)/(Date.UTC(year+1,0,1)-start);
  const {sin,cos,tan,acos}=Math;
  const offset=229.18*(.000075+.001868*cos(angle)-.032077*sin(angle)
    -.014615*cos(2*angle)-.040849*sin(2*angle));
  const decl=.006918-.399912*cos(angle)+.070257*sin(angle)
    -.006758*cos(2*angle)+.000907*sin(2*angle)-.002697*cos(3*angle)+.00148*sin(3*angle);
  const arc=acos(cos(90.833*degree)/(cos(latitude)*cos(decl))-tan(latitude)*tan(decl))/degree;
  const noon=720-4*longitude-offset;
  return {sunrise:midnight+(noon-4*arc)*60000,sunset:midnight+(noon+4*arc)*60000};
}

export function dayPeriod(now:number,bridge:Bridge="wylye"):Period{
  const {sunrise,sunset}=daylight(now,bridge);
  if(now<sunrise || now>=sunset+25*60000)return "night";
  if(now>=sunset-75*60000)return "evening";
  return Number(localHour.format(now))<12?"morning":"afternoon";
}

export function preview(setting:Setting):Landscape{
  return {...setting,night:setting.period==="night",preview:true,report:null};
}
export function sceneKey({season,sky,period}:Setting){
  return [season,sky,period].join("-");
}
export function skyLabel(sky:Sky,period:Period){
  return sky==="clear" && period==="night" ? "Clear" : labels[sky];
}

// Old seasonal links still open the original artwork. A third part fixes
// the time of day for sharing. This setting never reaches the railway API.
export function previewScene(value:string|null):Landscape|null {
  if(!value)return null;
  const parts=value.toLowerCase().split("-");
  const [season,condition="clear",time]=parts;
  if(!seasons.includes(season as Season) || parts.length>3 || parts.some(p=>!p))return null;
  const short=parts.length===2 && periods.includes(condition as Period);
  const sky=short?"clear":condition==="overcast"?"cloud":condition==="sunny"?"clear":condition==="rainy"?"rain":condition;
  const period=short?condition:time??(season==="winter" && (sky==="clear"||sky==="snow")?"night":"afternoon");
  if(!skies.includes(sky as Sky) || !periods.includes(period as Period))return null;
  return preview({season:season as Season,sky:sky as Sky,period:period as Period});
}

export function automaticScene(now:number,weather?:Weather|null,bridge:Bridge="wylye"):Landscape {
  const info=weather && recent(weather.at,now) && skies.includes(weather.sky) ? weather : null;
  const period=dayPeriod(now,bridge);
  const day=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/London"}).format(now);
  return {christmasEve:day.endsWith("-12-24"),season:localSeason(now),sky:info?.sky??"clear",period,night:period==="night",preview:false,report:info?.provider??null};
}

export function illustration({season,sky,period}:Setting){
  if(sky==="snow" && season==="winter")return period==="night"?"snow":"snow-day";
  if(sky==="clear"){
    if(period==="night")return season==="winter"?"frost":season+"-night";
    return period==="morning"?season+"-morning":season;
  }
  if(sky==="rain"||sky==="storm")return season==="winter"?"rain":season+"-wet";
  return season+"-cloud";
}

// Keep the wildlife and red fabric consistent across seasonal paintings.
// Five of the paintings already include the scarf or neckerchief.
const visitors = {
  spring: {sprite:"bee", name:"bumblebee"},
  summer: {sprite:"butterfly", name:"blue butterfly"},
  autumn: {sprite:"hedgehog", name:"hedgehog"},
  winter: {sprite:"robin", name:"robin"}
} as const;

export function walkDetails(view:Setting){
  const picture=illustration(view);
  const knitted=view.season==="autumn" || (view.season==="winter" && view.sky!=="clear") || view.sky==="snow";
  const painted=["winter","winter-morning","frost","snow-day","snow"].includes(picture);
  return {
    ...visitors[view.season],
    fabric:painted ? null : knitted ? "wool" : "cotton",
    accessory:knitted ? "red scarf" : "red neckerchief"
  } as const;
}

// MET Norway uses hourly intervals. Only the interval containing "now" qualifies.
type Forecast = {properties?:{timeseries?:{time:string;data?:{
  next_1_hours?:{summary?:{symbol_code?:string}}
}}[]}};
export function norwegianForecast(input:Forecast,now:number,bridge:Bridge="wylye"):Weather|null{
  const rows=input?.properties?.timeseries;
  if(!Array.isArray(rows))return null;
  const row=rows.find(({time})=>Date.parse(time)<=now && now-Date.parse(time)<3600000);
  const code=row?.data?.next_1_hours?.summary?.symbol_code;
  if(!row || typeof code!=="string")return null;
  const symbol=code.split("_")[0];
  const sky=symbol.includes("snow")?"snow":
    symbol.includes("thunder")?"storm":
    /rain|sleet/.test(symbol)?"rain":
    symbol==="fog"?"mist":symbol==="cloudy"?"cloud":
    ["clearsky","fair","partlycloudy"].includes(symbol)?"clear":null;
  if(!sky)return null;
  // Symbols for persistent rain, cloud and fog carry no day/night suffix.
  const night=code.endsWith("_night") || (!code.includes("_") && dayPeriod(now,bridge)==="night");
  return {sky,night,at:Date.parse(row.time),provider:"MET Norway"};
}
