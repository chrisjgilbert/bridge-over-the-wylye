"use client";
import {useEffect, useState, useMemo} from "react";
import {Clock3, MapPin, MoveLeft, MoveRight, TrainFront} from "lucide-react";
import {routes,nextTicket,freshBoard,retainBoard,londonTime,londonClock,shortName,type Board,type Crossing} from "../lib/rail";
import {useLandscape} from "./useLandscape";
import {skyLabel,locations,bridgeQuery,type Bridge} from "../lib/landscape";
import {ScenePicker} from "./ScenePicker";
import {Scene} from "./Scene";
import {RichmondScene} from "./RichmondScene";
import {PaintedTrain} from "./PaintedTrain";
import {Timetable} from "./Timetable";
import {GoodsTrain,Railcar} from "./Trains";

function Ornament(){
  return <svg viewBox="0 0 120 20" aria-hidden="true"><path d="M0 10L84 9v2ZM90 10l4-3 4 3-4 3Zm19-10q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10Z" fill="currentColor"/></svg>
}
function Countdown({train,now}:{train:Crossing;now:number}){
  const left=train.at-now;
  const minutes=Math.ceil(left/60000);
  const hours=Math.floor(minutes/60);
  return <div className="stub" data-planned={!!train.provisional}>
    <span className="caps">{train.provisional?"Planned in":left>0?"At bridge in":"At bridge"}</span>
    {left<=0?<strong className="now">Look out!</strong>:left<60000?
      <strong className="soon">Less than<br/>a minute</strong>:
      <div className={"count"+(hours>0&&minutes%60!==0?" split":"")}>
        {hours>0&&<div>{hours}<small>{hours===1?"hr":"hrs"}</small></div>}
        {(!hours||minutes%60!==0)&&<div>{minutes%60}<small>min</small></div>}
      </div>}
    <span className="due"><Clock3 aria-hidden="true" size={15} strokeWidth={2}/> {train.provisional?"":train.source==="timetable"?"Due":"Est."} {londonTime.format(train.at)}</span>
  </div>
}

function Ticket({t,i,now,loading,bridge}:{bridge:Bridge;t:Crossing|null|undefined;i:number;now:number;loading:boolean}){
  const directions=routes[bridge];
  const cls=t?.trainClass;
  const arrow=i?<MoveLeft size={23} strokeWidth={2.2}/>:<MoveRight size={23} strokeWidth={2.2}/>;
  const type=bridge==="richmond"?null:cls==="158"?"Class 158 Sprinter":cls==="159"?"Class 159":cls==="166"?"Class 166 Turbo":cls==="165"?"Class 165 Turbo":cls?"Class "+cls:"Passenger train";
  const description=t?.cargo?"To "+shortName(t.dest):t?[t.operator,type,t.coaches?t.coaches+(t.coaches===1?" coach":" coaches"):null].filter(Boolean).join("  ·  "):"";
  const dest=t?.cargo?t.operator:t?shortName(t.dest):"";
  const green=t?.operator==="GWR";
  return <article className={"ticket "+(i?"berry":"pine")} aria-label={"Next train from "+directions[i].label}>
    <div className="stock">
      <div className="trip">
        <div className="direction caps"><b aria-hidden="true">{arrow}</b>From {directions[i].label}</div>
        {t?<div key={t.id} className="enter">
          <h2 className={dest.length>20?"long":dest.length>16?"medium":""}>{dest}</h2>
          <div className="portrait" role="img" aria-label={bridge==="richmond"?"Illustration in South Western Railway colours":t?.cargo?t.operator:(green?"Illustration in GWR green":"Illustrative passenger train")+(t.coaches?", "+t.coaches+" coaches":"")}>
            {bridge==="richmond"?<PaintedTrain count={3} reverse={!!i}/>:t.cargo?<GoodsTrain reverse={!!i} stone={t.cargo==="stone"} engineering={t.cargo==="engineering"} containers={t.operator==="Container train"}/>:<Railcar swr={t?.operator==="South Western Railway"||t?.operator==="SW"} green={green} reverse={!!i} trainClass={cls} count={t.coaches||2}/>}
          </div>
          <p>{description}{t.provisional&&<strong className="uncertain">May not run</strong>}</p>
        </div>:<div className="waiting">
          <h2>{loading?"Checking trains…":t===null?"Updates paused":"No train listed"}</h2>
          <p>{loading?"Looking along the line":t===null?"Waiting for a fresh report":"No upcoming service in the current feed."}</p>
        </div>}
      </div>
      <div className="tear" aria-hidden="true"/>
      {t?<Countdown train={t} now={now}/>:<div className="stub"><TrainFront strokeWidth={1.4} size={42}/></div>}
    </div>
  </article>
}

// In-memory only. A scene URL change or a restored tab may remount the page.
// Reuse a valid report while the independent rail poll checks for updates.
const reports:Record<Bridge,Board|null>={wylye:null,richmond:null};
export function BridgeBoard({bridge}:{bridge:Bridge}){
  const richmond=bridge==="richmond";
  const location=locations[bridge];
  const {view,choose}=useLandscape(bridge);
  const [now,setNow]=useState(0);
  const [data,setData]=useState<Board|null>(null);
  const [checking,setChecking]=useState(true);
  useEffect(()=>{
    let previous=reports[bridge];
    const intervalMs=richmond?31000:50000;
    const clock=()=>setNow(Date.now());
    clock();
    const interval=setInterval(clock,500);
    let busy=false,closed=false,refreshed=0,failures=0;
    let poll:number|undefined;
    if(previous&&freshBoard(previous,Date.now()))setData(previous);
    async function get(){
      if(closed||document.hidden||busy)return;
      window.clearTimeout(poll);
      busy=true;refreshed=Date.now();
      let latest:Board|null=null;
      try{
        const answer=await fetch("/api/crossings"+bridgeQuery(bridge),{
          signal:AbortSignal.timeout(11500),cache:failures?"reload":"default"
        });
        if(answer.ok){
          const json=await answer.json() as Board;
          if(json.tracks?.length===2&&json.providers?.length&&freshBoard(json,Date.now()))latest=json;
        }
      }catch{/* Keep a recent report during a temporary loss of signal. */}
      busy=false;
      if(closed)return;
      reports[bridge]=previous=retainBoard(previous,latest,Date.now());
      setData(previous);
      failures=latest?0:failures+1;
      setChecking(false);
      poll=window.setTimeout(get,failures===1?6000:failures===2?15000:intervalMs);
    }
    function wake(){
      if(document.hidden)return;
      clock();
      if(!previous||!freshBoard(previous,Date.now())||Date.now()-refreshed>Math.min(intervalMs,35000)||failures)void get();
      else if(!busy){
        window.clearTimeout(poll);
        poll=window.setTimeout(get,Math.max(0,intervalMs-(Date.now()-refreshed)));
      }
    }
    void get();
    document.addEventListener("visibilitychange",wake);
    window.addEventListener("pageshow",wake);
    window.addEventListener("online",wake);
    window.addEventListener("focus",wake);
    return ()=>{
      closed=true;clearInterval(interval);window.clearTimeout(poll);
      document.removeEventListener("visibilitychange",wake);
      window.removeEventListener("pageshow",wake);
      window.removeEventListener("online",wake);
      window.removeEventListener("focus",wake);
    };
  },[bridge,richmond]);
  const current=data&&freshBoard(data,now)?data:null;
  const loading=checking&&!current;
  const unavailable=current?.tracks.findIndex(track=>track===null)??-1;
  const tickets=(current?.tracks??[null,null]).map(track=>nextTicket(track,now));
  const [first,second]=tickets.map(t=>t?.provisional?undefined:t??undefined);
  const next=useMemo(()=>[first,second],[first?.id,second?.id,first?.at,second?.at,first?.coaches,second?.coaches,first?.trainClass,second?.trainClass,first?.cargo,second?.cargo,first?.operator,second?.operator]);
  const LandscapeScene=richmond?RichmondScene:Scene;
  return <main data-bridge={bridge}>
    <section className="hero">
      {view && <LandscapeScene next={next} view={view}/>}
      <div className="corners">
        <nav className="bridges" aria-label="Choose a bridge">
          {Object.values(locations).map(place=>{
            const active=place===location;
            const label=place.place+", "+place.region+" · "+place.river;
            return <a key={place.path} href={place.path} aria-label={label} title={label}
              aria-current={active?"page":undefined}>
              {active&&<MapPin aria-hidden="true"/>}{place.place}
            </a>;
          })}
        </nav>
        <div className="scene-tools">
          {view && <ScenePicker view={view} choose={choose}/>}
          <span className="local"><Clock3 aria-hidden="true"/><time>{now?londonClock.format(now):"––:––:––"}</time></span>
        </div>
      </div>
      <h1><span className="topline"><Ornament/>The Bridge Over the<Ornament/></span><span className="title">{location.river}</span></h1>
    </section>
    <section className="board" aria-label="Next trains">
      <div className="tickets">
        {tickets.map((t,i)=><Ticket bridge={bridge} key={i} i={i} t={t} now={now} loading={loading}/>)}
      </div>
      <div className="estimate-note">
        <span role="status">{unavailable>=0&&"Times from "+routes[bridge][unavailable].label+" are unavailable. "}{current?richmond?"Bridge times are estimates. The painted trains are illustrative.":"Bridge times are estimates. Train colours are illustrative.":loading?"Checking departures in both directions…":"Waiting to reconnect to the rail feed."}</span>
        {current&&<span className="source"> {current.providers.join(" + ")} · Updated {londonTime.format(current.checked)}</span>}
      </div>
      <Timetable bridge={bridge} board={current} now={Math.floor(now/10000)*10000} loading={loading}/>
      <footer>
        <div className="credits">
          {current?.providers.includes("Trainiac")&&<a href="https://traini.ac/">Trainiac</a>}
          {current?.providers.includes("Realtime Trains")&&<a href="https://www.realtimetrains.co.uk/">Realtime Trains</a>}
          <span>Data © Network Rail and Rail Delivery Group</span>
          {view?.preview ? <span className="preview">{view.season} · {skyLabel(view.sky,view.period)} · {view.period} preview · <a href={location.path} onClick={e=>{e.preventDefault();choose(null);window.scrollTo({top:0})}}>Back to local weather</a></span> :
            view?.report ? <span>Weather · {skyLabel(view.sky,view.period)} via <a href={view.report==="MET Norway"?"https://api.met.no/":"https://open-meteo.com/"}>{view.report}</a></span> : null}
          <a href="https://github.com/chrisjgilbert/bridge-over-the-wylye">Open source (MIT)</a>
        </div>
      </footer>
    </section>
  </main>
}
