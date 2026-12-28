"use client";
import {useEffect,useImperativeHandle,useRef,useState,type Ref,type FormEvent} from "react";
import {BookOpen,Stamp as Punch,X,Plus,Volume2,VolumeX,TrainFront} from "lucide-react";
import {directions,londonTime,shortName,type Board} from "../lib/rail";
import {choices,kinds,nickname,type Kind,type Choice,type Stamp,type Book} from "../lib/stamps";
import {labels} from "../lib/landscape";
import {Railcar} from "./Trains";

const day=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",day:"numeric",month:"short",year:"numeric"});
const line=(side:number)=>side===-1?"Sherrington":("From "+directions[side].label);
const plural=(n:number,word:string)=>n+" "+word+(n===1?"":"s");
const clock=(at:number)=>day.format(at)+" · "+londonTime.format(at);
const title=(t:Choice)=>shortName(t.dest);
type Page="pick"|"form"|"saved"|"book";
type Totals=Pick<Book,"total"|"trains">;
export type BookHandle={spot:(t:Choice)=>void};

async function api<T>(path="",data?:object):Promise<T>{
  const res=await fetch("/api/stamps"+path,{cache:"no-store",signal:AbortSignal.timeout(15500),
    ...(data?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}:{})});
  const result=await res.json() as T & {error?:string};
  if(!res.ok)throw new Error(result.error||"Please try again.");
  return result;
}

// A single brief, breathy whistle, only after the server accepts a stamp.
function toot(ctx:AudioContext){
  const at=ctx.currentTime;
  const gain=ctx.createGain();
  gain.gain.setValueAtTime(0,at);
  gain.gain.linearRampToValueAtTime(.038,at+.04);
  gain.gain.linearRampToValueAtTime(.028,at+.22);
  gain.gain.linearRampToValueAtTime(0,at+.42);
  gain.connect(ctx.destination);
  for(const f of [915,926]){
    const osc=ctx.createOscillator();
    osc.frequency.setValueAtTime(f*.85,at);
    osc.frequency.exponentialRampToValueAtTime(f,at+.065);
    osc.frequency.exponentialRampToValueAtTime(f*.95,at+.38);
    osc.connect(gain);osc.start(at);osc.stop(at+.43);
  }
}

function Souvenir({s}:{s:Stamp}){
  const caption=[s.operator,s.trainClass?"Class "+s.trainClass:"",s.coaches?s.coaches+(s.coaches===1?" coach":" coaches"):""].filter(Boolean).join(" · ");
  return <article className="souvenir" aria-label={"Ticket "+s.number+" stamped by "+s.nickname}>
    <div className="souvenir-journey">
      <div className="ticket-date">{clock(s.at)}</div>
      <strong>{s.dest?shortName(s.dest):s.kind}</strong>
      <span>{line(s.side)}{s.dest?" · Est. crossing":" · Added by hand"}</span>
      <div className="mini-train">
        {s.kind==="Passenger train"||s.kind==="Railtour"?<Railcar reverse={s.side===1} green={s.operator==="GWR"} trainClass={s.trainClass} count={s.coaches}/>:
        <SpecialTrain kind={s.kind} reverse={s.side===1}/>}
      </div>
      {caption&&<span>{caption}</span>}
    </div>
    <div className="souvenir-stub">
      <span className="serial">Nº {String(s.number).padStart(4,"0")}</span>
      <div className="postmark"><span>✦ WYLYE ✦</span><strong>SEEN</strong><span>{s.season}</span></div>
      <b>{s.nickname}</b>
      {s.sky&&<small>{s.sky==="clear"?"Clear":labels[s.sky]}</small>}
    </div>
  </article>;
}

function SpecialTrain({kind,reverse}:{kind:Kind;reverse:boolean}){
  const steam=kind==="Steam train";
  return <svg viewBox="0 0 256 45" aria-hidden="true" style={{transform:reverse?"scaleX(-1)":undefined}}>
    <path d="M1 42H255M6 33H244" stroke="#342d2d" strokeWidth="3"/>
    {[3,82,161].map(x=><g key={x} transform={`translate(${x} 0)`}>
      <path d="M0 15H72L67 33H5Z" fill={x===161?"#185248":steam?"#893b30":x===3?"#975132":"#b78145"} stroke="#4f3324"/>
      {Array.from({length:7},(_,i)=><path key={i} d={`M${7+9*i} 17v14`} stroke={steam?"#ffda85":"#542d2377"} strokeWidth={steam?5:2}/>)}
      {[12,56].map(j=><circle key={j} cx={j} cy="37" r="5" fill="#2d2926" stroke="#655849"/>)}
    </g>)}
    <path d="M159 33V8H190V15H237L248 24V33Z" fill={kind==="Engineering train"?"#dc9423":"#17534c"} stroke="#31292b" strokeWidth="2"/>
    <path d="M167 12h15v10h-15zM190 25h53" fill="#fec862" stroke="#d49634" strokeWidth="2"/>
    {steam?<path d="M222 15V5L219 2H237L234 5V16M155 9V5H193V9" fill="#282e35"/>:<path fill="#23363e" d="M217 15H240L247 24H217Z"/>}
    {[179,208,233].map(x=><circle key={x} cx={x} cy="34" r="7" stroke="#331c22" strokeWidth="2" fill="#9d422e"/>)}
    <path d="M178 34H234" stroke="#d2b789" strokeWidth="2"/>
  </svg>
}

export function TrainBook({board,now,ref}:{board:Board|null;now:number;ref:Ref<BookHandle>}){
  const dialog=useRef<HTMLDialogElement>(null);
  const audio=useRef<AudioContext|null>(null);
  const [page,setPage]=useState<Page>("pick");
  const [chosen,select]=useState<Choice|null>(null);
  const [spotter,setSpotter]=useState("");
  const [sound,setSound]=useState(true);
  const [book,setBook]=useState<Book|null>(null);
  const [count,setCount]=useState<Totals|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [saved,setSaved]=useState<Stamp|null>(null);
  const [removing,confirmRemove]=useState<number|null>(null);
  const [manual,setManual]=useState({kind:kinds[0] as Kind,side:-1,at:0});
  const [openedAt,setOpenedAt]=useState(0);
  const pending=useRef(false);
  const serial=useRef(0);
  const trains=choices(board,now);
  const total=count?plural(count.trains,"train")+" · "+plural(count.total,"stamp"):"Public collection";

  useEffect(()=>{
    let active=true;
    async function refresh(){
      if(document.hidden || dialog.current?.open)return;
      const revision=serial.current;
      try{
        const result=await api<Totals>("?totals=1");
        if(active&&revision===serial.current)setCount(result);
      }catch{/* The board still works if the book is unavailable. */}
    }
    void refresh();
    const timer=setInterval(refresh,90000);
    document.addEventListener("visibilitychange",refresh);
    try{
      setSpotter(localStorage.getItem("wylye-alias")||"");
      setSound(localStorage.getItem("wylye-whistle")!=="off");
    }catch{}
    return ()=>{active=false;clearInterval(timer);document.removeEventListener("visibilitychange",refresh);void audio.current?.close()};
  },[]);

  function turn(p:Page){
    setError("");confirmRemove(null);setPage(p);
    dialog.current?.scrollTo(0,0);
  }
  async function run(fn:()=>Promise<void>){
    if(pending.current)return;
    pending.current=true;setBusy(true);setError("");serial.current++;
    try{await fn()}catch(e){
      setError(e instanceof Error && e.name==="Error"?e.message:"Couldn’t reach the book. Check your connection and try again.");
    }finally{pending.current=false;setBusy(false)}
  }
  async function load(older=false){
    const before=older&&book?.stamps.at(-1)?.number;
    const result=await api<Book>(before?"?before="+before:"");
    setBook(before&&book?{...result,stamps:[...book.stamps,...result.stamps]}:result);
    setCount(result);
  }
  function show(p:Page,t:Choice|null=null){
    if(pending.current)return;
    turn(p);select(t);setBook(null);
    dialog.current?.showModal();
    void run(()=>load());
  }
  useImperativeHandle(ref,()=>({spot:t=>show("form",t)}));
  function write(t:Choice|null){
    const at=Math.floor(Date.now()/60000)*60000;
    setOpenedAt(at);setManual({kind:kinds[0],side:-1,at});select(t);turn("form");
  }
  function submit(event:FormEvent){
    event.preventDefault();
    const alias=nickname(spotter);
    if(!alias){setError("Choose one nickname of up to 16 letters.");return}
    if(sound && typeof AudioContext!=="undefined"){
      try{audio.current??=new AudioContext();void audio.current.resume().catch(()=>{})}catch{}
    }
    void run(async()=>{
      const ticket=await api<Stamp>("",{action:"stamp",nickname:alias,...(chosen?{id:chosen.id,side:chosen.side}:manual)});
      setSpotter(alias);
      try{localStorage.setItem("wylye-alias",alias)}catch{}
      setSaved(ticket);turn("saved");
      if(sound && audio.current)try{toot(audio.current)}catch{}
      await load();
    });
  }
  function erase(number:number){
    return run(async()=>{
      await api("",{action:"remove",number});
      setSaved(null);turn("book");setBook(null);await load();
    });
  }
  function undo(s:Stamp){
    if(!s.mine)return null;
    return removing===s.number?<div className="undo-line">
      <button className="book-link" onClick={()=>confirmRemove(null)}>Keep ticket</button>
      <button className="book-link remove" disabled={busy} onClick={()=>void erase(s.number)}>Remove from public book</button>
    </div>:<button className="book-link" disabled={busy} onClick={()=>confirmRemove(s.number)}>Undo stamp</button>;
  }
  return <aside className="train-book" aria-label="Public train book">
    <div className="book-cover">
      <img src="/walk/guard.webp" alt=""/>
      <div className="cover-name"><div>Wylye Railway</div><h2>The train book</h2><p>{total}</p></div>
      <div className="cover-tools">
        <button className="log-btn gold" disabled={busy} onClick={()=>show("pick")}><Punch/>We saw it!</button>
        <button className="log-btn open-book" disabled={busy} onClick={()=>show("book")}><BookOpen/>Open book</button>
      </div>
    </div>
    <dialog ref={dialog} className="ledger" aria-labelledby="ledger-title" onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
      <div className="ledger-page">
        <header>
          <img src="/walk/guard.webp" alt=""/>
          <div><h2 id="ledger-title">{page==="pick"?"Which train?":page==="form"?"Stamp a ticket":page==="saved"?"We saw it!":"The train book"}</h2>
            <p>{page==="book"||page==="saved"?total:"Sherrington · River Wylye"}</p>
          </div>
          <button className="ledger-x" aria-label="Close train book" onClick={()=>dialog.current?.close()}><X/></button>
        </header>
        {page==="pick"&&<>
          <p className="log-intro">{trains.length?"Near the bridge in the last 20 minutes, or due in the next 90 seconds. Times are estimates.":"No recent passenger train is listed. You can still record a train you saw."}</p>
          {trains.map(t=><button className="pick-train" disabled={busy||!book} key={t.side+t.id} onClick={()=>write(t)}>
            <TrainFront/><span><b>{title(t)}</b><small>{line(t.side)} · {t.operator}</small></span><strong>{londonTime.format(t.at)}</strong>
          </button>)}
          <button className="log-btn green wide" disabled={busy||!book} onClick={()=>write(null)}><Plus/>Add a train by hand</button>
          <button className="book-link" onClick={()=>turn("book")}>View the public book</button>
        </>}
        {page==="form"&&<form onSubmit={submit}>
          {chosen?<div className="train-summary">
            <b>{title(chosen)}</b><span>{line(chosen.side)} · Est. {londonTime.format(chosen.at)}</span>
            <Railcar green={chosen.operator==="GWR"} count={chosen.coaches} trainClass={chosen.trainClass} reverse={!!chosen.side}/>
          </div>:<div className="manual-fields">
            <label>Train type<select value={manual.kind} onChange={e=>setManual({...manual,kind:e.target.value as Kind})}>
              {kinds.map(kind=><option key={kind}>{kind}</option>)}
            </select></label>
            <label>From<select value={manual.side} onChange={e=>setManual({...manual,side:Number(e.target.value)})}>
              <option value="-1">Not sure</option><option value="0">Warminster</option><option value="1">Salisbury</option>
            </select></label>
            <label>Time at the bridge (UK)<select value={manual.at} onChange={e=>setManual({...manual,at:Number(e.target.value)})}>
              {Array.from({length:61},(_,i)=>openedAt-i*60000).map(at=><option key={at} value={at}>{clock(at)}</option>)}
            </select></label>
          </div>}
          <label htmlFor="spotter">Your nickname</label>
          <input id="spotter" autoComplete="off" maxLength={16} required placeholder="e.g. Puffin" value={spotter}
            aria-describedby="public-notice" onChange={e=>setSpotter(e.target.value)}/>
          <div className="aliases">{["Puffin","Badger","Robin","Whiskers"].map(name=>
            <button key={name} type="button" aria-pressed={name===spotter} onClick={()=>setSpotter(name)}>{name}</button>)}</div>
          <p id="public-notice"><b>Anyone can see this ticket, nickname and time.</b> Pick a made-up name. This browser will remember it for next time.</p>
          <div className="log-actions">
            <button className="log-btn green" disabled={busy||!book}><Punch/>{busy?"Please wait…":"Stamp public ticket"}</button>
            <button type="button" aria-label="Train whistle" aria-pressed={sound} className="sound-btn" onClick={()=>{
              try{localStorage.setItem("wylye-whistle",sound?"off":"on")}catch{}
              setSound(!sound);
            }}>{sound?<Volume2/>:<VolumeX/>}</button>
          </div>
          <button type="button" className="book-link" disabled={busy} onClick={()=>turn("pick")}>Choose another train</button>
        </form>}
        {page==="saved"&&saved&&<div className="celebrate">
          <div className="reward"><picture><source media="(prefers-reduced-motion: reduce)" srcSet="/walk/guard.webp"/><img alt="" src="/walk/happy.webp"/></picture><p role="status">Ticket stamped for <b>{saved.nickname}</b></p></div>
          <Souvenir s={saved}/>
          <button className="log-btn green wide" disabled={busy} onClick={()=>turn("book")}><BookOpen/>See all tickets</button>
          {undo(saved)}
        </div>}
        {page==="book"&&<>
          <p className="log-intro">A public collection of trains seen at the bridge. Nicknames are shared by visitors. Train colours are illustrative.</p>
          <button className="log-btn green wide" onClick={()=>turn("pick")} disabled={busy}><Punch/>We saw it!</button>
          {book?.total===0&&<p className="first-stamp">The first page is waiting for a train.</p>}
          {book?.stamps.map(s=><div key={s.number}><Souvenir s={s}/>{undo(s)}</div>)}
          {book?.more&&<button className="book-link" disabled={busy} onClick={()=>void run(()=>load(true))}>Earlier tickets</button>}
        </>}
        {busy&&!book&&<p role="status">Opening the book…</p>}
        {error&&<p role="alert">{error} {!book&&<button className="book-link" onClick={()=>void run(()=>load())}>Try again</button>}</p>}
      </div>
    </dialog>
  </aside>;
}
