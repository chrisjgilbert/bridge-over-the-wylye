// Seasons follow local meteorological months, even for visitors in another time zone.
const month = new Intl.DateTimeFormat("en-GB", {timeZone: "Europe/London", month:"numeric"});
export const seasons = ["winter","spring","summer","autumn"] as const;
export const skies = ["clear","cloud","mist","rain","storm","snow"] as const;
export type Season = typeof seasons[number];
export type Sky = typeof skies[number];
export type Weather = { sky:Sky; at:number; night:boolean; provider:"Open-Meteo"|"MET Norway" };
export type Landscape = { season:Season; sky:Sky; night:boolean; preview:boolean; report:Weather["provider"]|null };
export const labels: Record<Sky,string> = {
  clear:"Fair", cloud:"Overcast", mist:"Fog", rain:"Rain", storm:"Thunderstorms", snow:"Snow"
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
// Only the artwork can be previewed. Never override the clock or train times.
export function previewScene(value:string|null):Landscape|null {
  if (!value) return null;
  const [season,sky="clear",...extra]=value.split("-");
  if(extra.length || !seasons.includes(season as Season) || !skies.includes(sky as Sky)) return null;
  return {season:season as Season,sky:sky as Sky,preview:true,report:null,night:false};
}
export function automaticScene(now:number,weather?:Weather|null):Landscape {
  const info=weather && recent(weather.at,now) && skies.includes(weather.sky) ? weather : null;
  return {season:localSeason(now),sky:info?.sky??"clear",night:info?.night===true,preview:false,report:info?.provider??null};
}
export function illustration({season,sky}:Landscape){
  if(sky==="snow") return "snow";
  const damp = sky!=="clear";
  if(season==="winter") return damp ? "rain" : "frost";
  return season+(damp?"-wet":"");
}

// MET Norway uses hourly intervals. Only the interval containing "now" qualifies.
type Forecast = {properties?:{timeseries?:{time:string;data?:{
  next_1_hours?:{summary?:{symbol_code?:string}}
}}[]}};
export function norwegianForecast(input:Forecast,now:number):Weather|null{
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
  const hour=new Date(now).getUTCHours();
  const night=code.endsWith("_night") || (!code.includes("_") && (hour<6||hour>=20));
  return {sky,night,at:Date.parse(row.time),provider:"MET Norway"};
}
