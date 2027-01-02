"use client";
import {memo,useEffect,useState} from "react";
import {CalendarDays,ChevronDown,Footprints,MoveLeft,MoveRight} from "lucide-react";
import {dayKey,plusDays,routes,londonTime,shortName,walk,type Board} from "../lib/rail";
import {upcomingSpecials,reviewDue} from "../lib/specials";
import type {Bridge} from "../lib/landscape";
import {PaintedTrain} from "./PaintedTrain";
import {ChristmasTrain,GoodsTrain,Railcar} from "./Trains";

const heading=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",weekday:"long",day:"numeric",month:"long"});

const tourDate=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",weekday:"short",day:"numeric",month:"short",year:"numeric"});
function SteamDiary({today}:{today:string}){
  const tours=upcomingSpecials(today);
  if(!tours.length)return null;
  const date=(day:string)=>tourDate.format(new Date(day+"T12:00Z"));
  return <details className="diary">
    <summary>
      <span className="engraving"><ChristmasTrain compact/></span>
      <span className="tour-label">Steam specials</span>
      <span className="tour-date">{tours[0].day===today?"Today":date(tours[0].day)}</span>
      <ChevronDown size={18} aria-hidden="true"/>
    </summary>
    <div className="tour-body">
      <p>These tours may cross the bridge. Check the operator’s route before setting out.</p>
      {tours.map(t=><a key={t.source} href={t.source} target="_blank" rel="noopener noreferrer">
        <time dateTime={t.day}>{date(t.day)}</time>
        <span><strong>{t.name}</strong>
          <span className="steam-direction">{t.from==="Salisbury"?<MoveLeft aria-hidden="true"/>:<MoveRight aria-hidden="true"/>}From {t.from}</span>
          {t.route}
          <small>{reviewDue(t,today)?"Route due for review":"Route checked "+date(t.checked)} · Bridge time unconfirmed</small>
        </span>
        <span>Tour details ↗</span>
      </a>)}
    </div>
  </details>;
}

export const Timetable=memo(function Timetable({board,now,loading,bridge}:{bridge:Bridge;board:Board|null;now:number;loading:boolean}){

  const richmond=bridge==="richmond";
  const directions=routes[bridge];
  const [goods,setGoods]=useState(false);
  const [choice,setChoice]=useState("");
  const [remote,setRemote]=useState<{day:string;data:Board|null}|null>(null);
  const today=dayKey(now),tomorrow=plusDays(today,1);
  const day=choice>=today?choice:today;
  const future=!richmond && day!==today && board?.freight==="detailed";
  const results=future?(remote?.day===day?remote.data:undefined):board;
  useEffect(()=>{
    if(!future)return;
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    let current=true;
    setRemote(null);
    fetch("/api/crossings?date="+day,{signal:controller.signal}).then(async r=>{
      if(!r.ok)throw new Error();
      const data=await r.json() as Board;
      if(current)setRemote({day,data});
    }).catch(()=>{if(current)setRemote({day,data:null})});
    return ()=>{current=false;clearTimeout(timeout);controller.abort()};
  },[future,day]);
  const all=results?.tracks.flatMap((track,i)=>(track||[]).filter(t=>t.at>=now && dayKey(t.at)===day)
    .map(t=>({...t,i}))).sort((a,b)=>a.at-b.at)||[];
  const trains=goods?all.filter(t=>t.cargo):all;
  const noon=Date.parse(day+"T12:00Z");
  const slot=!goods?walk(all,now,day):undefined;
  const partial=results?.tracks.some(t=>t===null);
  const missing=results?.tracks[0]===null?0:1;
  const rolling=day>today&&!future;
  return <section className="timetable" aria-labelledby="timetable-title">
    {!richmond && now>0&&<SteamDiary today={today}/>}
    <h3 id="timetable-title"><CalendarDays size={20} aria-hidden="true"/> Train timetable</h3>
    <div className="paper">
      <div className="tt-tools">
        <div role="group" aria-label="Timetable date">
          <button aria-pressed={day===today} onClick={()=>setChoice("")}>Today</button>
          <button aria-pressed={day===tomorrow} onClick={()=>setChoice(tomorrow)}>Tomorrow</button>
          {!richmond && board?.freight==="detailed"&&<label className={day>tomorrow?"picked":""}><CalendarDays size={17}/>Pick a date
            <input aria-label="Pick a date" type="date" min={today} max={plusDays(today,7)} value={day}
              onChange={e=>{const v=e.target.value;if(v>=today&&v<=plusDays(today,7))setChoice(v)}}/>
          </label>}
        </div>
        {!richmond && <div className="tt-filter" role="group" aria-label="Train type">
          <button aria-pressed={!goods} onClick={()=>setGoods(false)}>All trains</button>
          <button aria-pressed={goods} onClick={()=>setGoods(true)}>Goods trains</button>
        </div>}
      </div>
      <h4 aria-live="polite">{now?heading.format(noon):"Today"}</h4>
      {!richmond && !goods && upcomingSpecials(day).filter(t=>t.day===day).map(t=>
        <p className="steam-today" key={t.source}><a href={t.source} target="_blank" rel="noopener noreferrer">{t.name}</a> may pass from {t.from}. Bridge time unconfirmed.</p>)}
      {!goods && slot && !partial && <div className="walk">
        <Footprints aria-hidden="true" size={27}/>
        <div><strong>A good time for a walk</strong>
        <p>{slot.count} trains expected{slot.goods?", including "+(slot.goods===1?"a goods train":slot.goods+" goods trains"):""}.</p></div>
        <div className="walk-times">
          <span>First train <b>{londonTime.format(slot.start)}</b></span>
          <span>Last train <b>{londonTime.format(slot.end)}</b></span>
        </div>
      </div>}
      <div className="tt-info" role="status">
        {loading||results===undefined?"Checking times…":!results?"Timetable unavailable. Choose another day or try again shortly.":<>
          {partial&&"Times from "+directions[missing].label+" are unavailable. "}
          {rolling&&"Only services within the next 24 hours can appear here. "}
          {richmond?"Passenger trains only.":results.freight==="detailed"?(trains.some(t=>t.asRequired)?"Optional trains run only when needed. Planned freight may not run.":"Planned freight may not run."):results.freight==="offline"?"Goods train reports are unavailable.":results.freight==="partial"?"Some goods train reports are unavailable.":"Goods trains appear only after a matching local movement report."}
          {trains.length===0&&<strong>{partial?"No "+(goods?"goods ":"")+"trains listed from "+directions[1-missing].label+".":goods?rolling?"No advance goods times available.":"No goods trains listed for this date.":rolling?"Tomorrow’s times aren’t available yet.":"No more trains listed for this day."}</strong>}
        </>}
      </div>
      {trains.length>0&&<ol className="running">
        {trains.map(t=><li key={t.i+t.id} className={t.cargo?"goods":""}>
          <div className="when"><time dateTime={new Date(t.at).toISOString()}>{londonTime.format(t.at)}</time><small>{t.asRequired?"Optional":t.provisional?"Planned":t.source==="forecast"?"Est.":"Due"}</small></div>
          <div className="little" aria-hidden="true">{richmond?<PaintedTrain count={2} reverse={!!t.i}/>:t.cargo?<GoodsTrain compact reverse={!!t.i} stone={t.cargo==="stone"} engineering={t.cargo==="engineering"} containers={t.operator==="Container train"}/>:<Railcar swr={t?.operator==="South Western Railway"||t?.operator==="SW"} green={t.operator==="GWR"} compact reverse={!!t.i} trainClass={t.trainClass}/>}</div>
          <div className="place"><strong>{shortName(t.dest)}</strong>
            <small>{t.operator}{!!t.coaches&&" · "+t.coaches+(t.coaches===1?" coach":" coaches")}</small></div>
          <div className={"from "+(t.i?"west":"")}>{t.i?<MoveLeft aria-hidden="true"/>:<MoveRight aria-hidden="true"/>}From {directions[t.i].label}</div>
        </li>)}
      </ol>}
      {results?.providers.length?<div className="tt-note">UK time · Bridge estimates from {results.providers.join(" + ")}</div>:null}
    </div>
  </section>
});
