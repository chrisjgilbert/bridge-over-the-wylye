"use client";
import {memo, useRef} from "react";
import {
  ChevronDown, Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow,
  Flower2, Leaf, Moon, MoonStar, RotateCcw, Snowflake, Sun, Sunrise, Sunset, Trees, X,
  type LucideIcon
} from "lucide-react";
import {periods,skyLabel,type Landscape,type Setting,type Season,type Sky,type Period} from "../lib/landscape";

const seasonIcons:Record<Season,LucideIcon>={spring:Flower2,summer:Trees,autumn:Leaf,winter:Snowflake};
const weatherIcons:Record<Sky,LucideIcon>={clear:Sun,cloud:Cloud,rain:CloudRain,mist:CloudFog,storm:CloudLightning,snow:CloudSnow};
const timeIcons:Record<Period,LucideIcon>={morning:Sunrise,afternoon:Sun,evening:Sunset,night:MoonStar};
const conditions=["clear","cloud","rain","mist","storm","snow"] as const;
const year=["spring","summer","autumn","winter"] as const;
const titleCase=(word:string)=>word.charAt(0).toUpperCase()+word.slice(1);
type Props={view:Landscape; choose:(setting:Setting|null)=>void};

export const ScenePicker=memo(function ScenePicker({view,choose}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const Icon=view.sky==="clear"&&view.night?MoonStar:weatherIcons[view.sky];
  const weather=skyLabel(view.sky,view.period);
  function option(group:keyof Setting,key:string,Symbol:LucideIcon,label=titleCase(key)){
    return <button type="button" key={key} aria-pressed={view[group]===key}
      onClick={()=>choose({season:view.season,sky:view.sky,period:view.period,[group]:key})}>
      <Symbol aria-hidden="true"/>{label}
    </button>;
  }
  return <>
    <button type="button" className="scene-toggle" data-preview={view.preview}
      aria-haspopup="dialog" aria-label={view.preview?"Preview scenes":"Explore scenes"}
      title={titleCase(view.season)+" · "+weather+" · "+titleCase(view.period)}
      onClick={()=>dialog.current?.showModal()}>
      <Icon aria-hidden="true"/><span>{view.preview?"Preview":"Scenes"}</span><ChevronDown aria-hidden="true"/>
    </button>
    <dialog ref={dialog} className="scene-book" aria-labelledby="scene-title"
      onClick={e=>{ if(e.target===e.currentTarget)dialog.current?.close(); }}>
      <div className="book-page">
        <div className="book-head">
          <h2 id="scene-title">The river through the year</h2>
          <button type="button" className="book-close" aria-label="Close scenes" onClick={()=>dialog.current?.close()}><X/></button>
        </div>
        <div className="scene-choices" role="group" aria-label="Season">
          {year.map(s=>option("season",s,seasonIcons[s]))}
        </div>
        <div className="scene-choices conditions" role="group" aria-label="Weather">
          {conditions.map(s=>option("sky",s,s==="clear"&&view.night?Moon:weatherIcons[s],skyLabel(s,view.period)))}
        </div>
        <div className="scene-choices" role="group" aria-label="Time of day">
          {periods.map(p=>option("period",p,timeIcons[p]))}
        </div>
        <div className="book-foot">
          <button className="follow" type="button" onClick={()=>{choose(null);dialog.current?.close()}}>
            <RotateCcw aria-hidden="true"/>Use local weather
          </button>
          <button className="book-done" type="button" onClick={()=>dialog.current?.close()}>Done</button>
        </div>
        <p className="book-note">Choose a view without changing the train times.</p>
      </div>
    </dialog>
  </>;
});
