"use client";
import {useEffect, useState, useMemo} from "react";
import {Clock3, MapPin, MoveLeft, MoveRight, Radio, TrainFront} from "lucide-react";
import {directions,nextTicket,freshBoard,retainBoard,londonTime,londonClock,shortName,type Board,type Crossing} from "../lib/rail";
import {useLandscape} from "../components/useLandscape";
import {skyLabel} from "../lib/landscape";
import {ScenePicker} from "../components/ScenePicker";
import {Scene} from "../components/Scene";
import {Timetable} from "../components/Timetable";
import {GoodsTrain,Railcar} from "../components/Trains";

function Ornament(){
  return <svg viewBox="0 0 120 20" aria-hidden="true"><path d="M0 10L84 9v2ZM90 10l4-3 4 3-4 3Zm19-10q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10Z" fill="currentColor"/></svg>
}
function Countdown({train,now}:{train:Crossing;now:number}){
  const left=train.at-now;
  const minutes=Math.ceil(left/60000);
  const hours=Math.floor(minutes/60);
  return <div className="stub">
    <span className="caps">{train.provisional?"Planned in":left>0?"At bridge in":"At bridge"}</span>
    {left<=0?<strong className="now">Look out!</strong>:left<60000?
      <strong className="soon">Less than<br/>a minute</strong>:
      <div className="count">
        {hours>0&&<div>{hours}<small>{hours===1?"hr":"hrs"}</small></div>}
        {(!hours||minutes%60!==0)&&<div>{minutes%60}<small>min</small></div>}
      </div>}
    <span className="due"><Clock3 aria-hidden="true" size={15} strokeWidth={2}/> {train.provisional?"":train.source==="timetable"?"Due":"Est."} {londonTime.format(train.at)}</span>
  </div>
}

function Ticket({t,i,now,loading}:{t:Crossing|null|undefined;i:number;now:number;loading:boolean}){
  const cls=t?.trainClass;
  const arrow=i?<MoveLeft size={23} strokeWidth={2.2}/>:<MoveRight size={23} strokeWidth={2.2}/>;
  const type=cls==="158"?"Class 158 Sprinter":cls==="166"?"Class 166 Turbo":cls==="165"?"Class 165 Turbo":cls?"Class "+cls:"Passenger train";
  const description=t?.cargo?"To "+shortName(t.dest)+(t.provisional?" · May not run":""):t?[t.operator,type,t.coaches?t.coaches+(t.coaches===1?" coach":" coaches"):null].filter(Boolean).join("  ·  "):"";
  const dest=t?.cargo?t.operator:t?shortName(t.dest):"";
  const green=t?.operator==="GWR";
  return <article className={"ticket "+(i?"berry":"pine")} aria-label={"Next train from "+directions[i].label}>
    <div className="stock">
      <div className="trip">
        <div className="direction caps"><b aria-hidden="true">{arrow}</b>From {directions[i].label}</div>
        {t?<div key={t.id} className="enter">
          <h2 className={dest.length>20?"long":dest.length>16?"medium":""}>{dest}</h2>
          <div className="portrait" role="img" aria-label={t?.cargo?t.operator:(green?"Illustration in GWR green":"Illustrative passenger train")+(t.coaches?", "+t.coaches+" coaches":"")}>
            {t.cargo?<GoodsTrain reverse={!!i} stone={t.cargo==="stone"}/>:<Railcar green={green} reverse={!!i} trainClass={cls} count={t.coaches||2}/>}
          </div>
          <p>{description}</p>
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
let previous:Board|null=null;
export default function Page(){
  const {view,choose}=useLandscape();
  const [now,setNow]=useState(0);
  const [data,setData]=useState<Board|null>(null);
  const [checking,setChecking]=useState(true);
  useEffect(()=>{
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
        const answer=await fetch("/api/crossings",{
          signal:AbortSignal.timeout(11500),cache:failures?"reload":"default"
        });
        if(answer.ok){
          const json=await answer.json() as Board;
          if(json.tracks?.length===2&&json.providers?.length&&freshBoard(json,Date.now()))latest=json;
        }
      }catch{/* Keep a recent report during a temporary loss of signal. */}
      busy=false;
      if(closed)return;
      previous=retainBoard(previous,latest,Date.now());
      setData(previous);
      failures=latest?0:failures+1;
      setChecking(false);
      poll=window.setTimeout(get,failures===1?6000:failures===2?15000:50000);
    }
    function wake(){
      if(document.hidden)return;
      clock();
      if(!previous||!freshBoard(previous,Date.now())||Date.now()-refreshed>35000||failures)void get();
      else if(!busy){
        window.clearTimeout(poll);
        poll=window.setTimeout(get,Math.max(0,50000-(Date.now()-refreshed)));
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
  },[]);
  const current=data&&freshBoard(data,now)?data:null;
  const loading=checking&&!current;
  const tickets=(current?.tracks??[null,null]).map(track=>nextTicket(track,now));
  const [first,second]=tickets.map(t=>t?.provisional?undefined:t??undefined);
  const next=useMemo(()=>[first,second],[first?.id,second?.id,first?.at,second?.at,first?.coaches,second?.coaches,first?.trainClass,second?.trainClass,first?.cargo,second?.cargo]);
  const live=next.some(t=>t?.source==="forecast");
  const mode=loading?"Checking times":!current?"Rail feed offline":live?"Live estimates":"Timetable";
  return <main>
    <section className="hero">
      {view && <Scene next={next} view={view}/>}
      <div className="corners">
        <span><MapPin aria-hidden="true"/>Sherrington, Wiltshire</span>
        <div className="scene-tools">
          {view && <ScenePicker view={view} choose={choose}/>}
          <span className="local"><Clock3 aria-hidden="true"/><time>{now?londonClock.format(now):"––:––:––"}</time></span>
        </div>
      </div>
      <h1><span className="topline"><Ornament/>The Bridge Over the<Ornament/></span><span className="title">River Wylye</span></h1>
    </section>
    <section className="board" aria-label="Next trains">
      <div className="heading">
        <span className="line"/>
        <h3>Next over the bridge</h3>
        <span className="line"/>
        <div className={"status "+(live?"fresh":"")} role="status"><Radio size={17} aria-hidden="true"/>{mode}</div>
      </div>
      <div className="tickets">
        {tickets.map((t,i)=><Ticket key={i} i={i} t={t} now={now} loading={loading}/>)}
      </div>
      <div className="estimate-note">
        <span>{current?"Bridge times are estimates. Train colours are illustrative.":loading?"Checking departures in both directions…":"Waiting to reconnect to the rail feed."}</span>
        {current&&<span className="source"> {current.providers.join(" + ")} · Updated {londonTime.format(current.checked)}</span>}
      </div>
      <Timetable board={current} now={Math.floor(now/10000)*10000} loading={loading}/>
      <footer>
        <div className="credits">
          {current?.providers.includes("Realtime Trains")&&<a href="https://www.realtimetrains.co.uk/">Realtime Trains</a>}
          <span>Data © Network Rail and Rail Delivery Group</span>
          {view?.preview ? <span className="preview">{view.season} · {skyLabel(view.sky,view.period)} · {view.period} preview · <a href="/" onClick={e=>{e.preventDefault();choose(null);window.scrollTo({top:0})}}>Back to local weather</a></span> :
            view?.report ? <span>Weather · {skyLabel(view.sky,view.period)} via <a href={view.report==="MET Norway"?"https://api.met.no/":"https://open-meteo.com/"}>{view.report}</a></span> : null}
          <a href="https://github.com/chrisjgilbert/bridge-over-the-wylye">Open source (MIT)</a>
        </div>
      </footer>
    </section>
  </main>
}
