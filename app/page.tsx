"use client";
import {useEffect, useState, useMemo,useRef} from "react";
import {Clock3, MapPin, MoveLeft, MoveRight, Radio, TrainFront, Stamp} from "lucide-react";
import {directions,example,londonTime,londonClock,shortName,type Board,type Crossing} from "../lib/rail";
import {useLandscape} from "../components/useLandscape";
import {skyLabel} from "../lib/landscape";
import {ScenePicker} from "../components/ScenePicker";
import {Scene} from "../components/Scene";
import {TrainBook,type BookHandle} from "../components/TrainBook";
import {eligible,type Choice} from "../lib/stamps";
import {Railcar} from "../components/Trains";

function Ornament(){
  return <svg viewBox="0 0 120 20" aria-hidden="true"><path d="M0 10L84 9v2ZM90 10l4-3 4 3-4 3Zm19-10q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10Z" fill="currentColor"/></svg>
}
function Countdown({train,now}:{train:Crossing;now:number}){
  const left=Math.ceil((train.at-now)/1000);
  const hour=left>=3600;
  const m=Math.floor(left/(hour?3600:60));
  const s=Math.floor(left/(hour?60:1))%60;
  return <div className="stub">
    <span className="caps">{left>0?"At bridge in":"At bridge"}</span>
    {left>0?<div className="count" aria-label={m+(hour?" hours ":" minutes ")+s+(hour?" minutes":" seconds")}>
      <div>{String(m).padStart(2,"0")}<small>{hour?"hrs":"min"}</small></div>
      <span className="colon">:</span>
      <div>{String(s).padStart(2,"0")}<small>{hour?"min":"sec"}</small></div>
    </div>:<strong className="now">Look out!</strong>}
    <span className="due"><Clock3 aria-hidden="true" size={15} strokeWidth={2}/> {train.source==="timetable"?"Due":"Est."} {londonTime.format(train.at)}</span>
  </div>
}

function Ticket({rows,i,now,loading,spot}:{spot:(t:Choice)=>void;rows:Crossing[]|null;i:number;now:number;loading:boolean}){
  const t=rows?.[0];
  const cls=t?.trainClass;
  const arrow=i?<MoveLeft size={23} strokeWidth={2.2}/>:<MoveRight size={23} strokeWidth={2.2}/>;
  const type=cls==="158"?"Class 158 Sprinter":cls==="166"?"Class 166 Turbo":cls==="165"?"Class 165 Turbo":cls?"Class "+cls:"Passenger train";
  const description=t?[t.operator,type,t.coaches?t.coaches+(t.coaches===1?" coach":" coaches"):null].filter(Boolean).join("  ·  "):"";
  const dest=t?shortName(t.dest):"";
  const green=t?.operator==="GWR";
  return <article className={"ticket "+(i?"berry":"pine")} aria-label={"Next train from "+directions[i].label}>
    <div className="stock">
      <div className="trip">
        <div className="direction caps"><b aria-hidden="true">{arrow}</b>From {directions[i].label}</div>
        {t?<div key={t.id} className="enter">
          <h2 className={dest.length>20?"long":dest.length>16?"medium":""}>{dest}</h2>
          <div className="portrait" role="img" aria-label={(green?"Illustration in GWR green":"Illustrative passenger train")+(t.coaches?", "+t.coaches+" coaches":"")}>
            <Railcar green={green} reverse={!!i} trainClass={cls} count={t.coaches||2}/>
          </div>
          <p>{description}</p>
          {eligible(t,now)&&<button className="near-stamp" onClick={()=>spot({...t,side:i})}><Stamp size={19}/>We saw it!</button>}
        </div>:<div className="waiting">
          <h2>{loading?"Checking trains…":rows?"No train listed":"Updates paused"}</h2>
          <p>{loading?"Looking along the line":rows?"No upcoming service in the current feed.":"Waiting for a fresh report"}</p>
        </div>}
      </div>
      <div className="tear" aria-hidden="true"/>
      {t?<Countdown train={t} now={now}/>:<div className="stub"><TrainFront strokeWidth={1.4} size={42}/></div>}
    </div>
  </article>
}

export default function Page(){
  const {view,choose}=useLandscape();
  const log=useRef<BookHandle>(null);
  const [now,setNow]=useState(0);
  const [data,setData]=useState<Board|null>(null);
  const [start,setStart]=useState(0);
  const [everConnected,setEver]=useState(false);
  useEffect(()=>{
    const clock=()=>setNow(Date.now());
    clock();
    const interval=setInterval(clock,500);
    let busy=false,closed=false,refreshed=0;
    async function get(){
      if(document.hidden||busy||Date.now()-refreshed<35000)return;
      busy=true;refreshed=Date.now();
      let latest:Board|null=null;
      try{
        const answer=await fetch("/api/crossings",{signal:AbortSignal.timeout(11500)});
        if(answer.ok){
          const json=await answer.json() as Board;
          if(json.tracks?.length===2&&json.providers?.length&&Math.abs(json.checked-Date.now())<180000)latest=json;
        }
      }catch{/* A marking on the board distinguishes the storybook fallback. */}
      busy=false;
      if(closed)return;
      if(latest){
        setEver(true);setData(latest);
      }else{
        setStart(t=>t||Date.now());
        setData(null);
      }
    }
    void get();
    const poll=setInterval(get,50000);
    function wake(){if(!document.hidden){clock();void get()}}
    document.addEventListener("visibilitychange",wake);
    return ()=>{closed=true;clearInterval(interval);clearInterval(poll);document.removeEventListener("visibilitychange",wake)};
  },[]);
  const current=data&&now-data.checked<180000?data:null;
  const demo=!!start&&!current&&!everConnected;
  const loading=!start&&!current&&!everConnected;
  const tracks=current?current.tracks.map(list=>list?list.filter(t=>t.at+6500>now):null):demo?example(now,start):[null,null];
  const first=tracks[0]?.[0],second=tracks[1]?.[0];
  const next=useMemo(()=>[first,second],[first?.id,second?.id,first?.at,second?.at,first?.coaches,second?.coaches,first?.trainClass,second?.trainClass]);
  const live=next.some(t=>t?.source==="forecast");
  const mode=demo?"Demo timetable":loading?"Checking times":!current?"Rail feed offline":live?"Live estimates":"Timetable";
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
    <section className="board" aria-label="Next passenger trains">
      <div className="heading">
        <span className="line"/>
        <h3>Next over the bridge</h3>
        <span className="line"/>
        <div className={"status "+(live?"fresh":"")} role="status"><Radio size={17} aria-hidden="true"/>{mode}</div>
      </div>
      <div className="tickets">
        {tracks.map((rows,i)=><Ticket key={i} i={i} rows={rows} now={now} loading={loading} spot={t=>log.current?.spot(t)}/>)}
      </div>
      <div className="estimate-note">
        <span>{demo?"Live feed unavailable. These are example journeys.":current?"Bridge times are estimates. Train colours are illustrative.":loading?"Checking departures in both directions…":"Waiting to reconnect to the rail feed."}</span>
        {current&&<span className="source"> {current.providers.join(" + ")} · Updated {londonTime.format(current.checked)}</span>}
      </div>
    </section>
    <div className="book-area">
      <TrainBook ref={log} board={current} now={now}/>
      <footer>
        <div className="credits">
          <span>Data © Network Rail and Rail Delivery Group</span>
          {view?.preview ? <span className="preview">{view.season} · {skyLabel(view.sky,view.period)} · {view.period} preview · <a href="/" onClick={e=>{e.preventDefault();choose(null);window.scrollTo({top:0})}}>Back to local weather</a></span> :
            view?.report ? <span>Weather · {skyLabel(view.sky,view.period)} via <a href={view.report==="MET Norway"?"https://api.met.no/":"https://open-meteo.com/"}>{view.report}</a></span> : null}
          <a href="https://github.com/chrisjgilbert/bridge-over-the-wylye">Open source (MIT)</a>
        </div>
      </footer>
    </div>
  </main>
}
