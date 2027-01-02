"use client";
import {useCallback, useEffect, useRef, useState} from "react";
import {bridgeQuery,type Bridge,automaticScene, preview, previewScene, sceneKey, type Landscape, type Setting, type Weather} from "../lib/landscape";

export function useLandscape(bridge:Bridge){
  const [view,setView]=useState<Landscape|null>(null);
  const manual=useRef<Landscape|null>(null);
  const weather=useRef<Weather|null>(null);
  const refresh=useRef<()=>void>(()=>{});

  const choose=useCallback((setting:Setting|null)=>{
    const url=new URL(window.location.href);
    if(setting)url.searchParams.set("scene",sceneKey(setting));
    else url.searchParams.delete("scene");
    window.history.replaceState(window.history.state,"",url);
    manual.current=setting?preview(setting):null;
    setView(manual.current??automaticScene(Date.now(),weather.current,bridge));
    if(!manual.current)refresh.current();
  },[bridge]);

  useEffect(()=>{
    let closed=false,busy=false,next=0;
    function paint(){
      if(closed || manual.current)return;
      const v=automaticScene(Date.now(),weather.current,bridge);
      setView(old=>old && !old.preview && old.season===v.season && old.sky===v.sky &&
        old.period===v.period && old.christmasEve===v.christmasEve && old.report===v.report ? old : v);
    }
    async function check(){
      if(closed || document.hidden || manual.current)return;
      paint();
      if(busy || Date.now()<next)return;
      busy=true;
      try{
        const res=await fetch("/api/weather"+bridgeQuery(bridge),{signal:AbortSignal.timeout(10500)});
        if(res.ok && !closed)weather.current=(await res.json() as {weather:Weather|null}).weather;
      }catch{/* Keep a recent report until it expires. */}
      busy=false;
      const expires=(weather.current?.at??0)+3600000;
      next=expires>Date.now() ? Math.min(expires,Date.now()+15*60000) : Date.now()+5*60000;
      paint();
    }
    function followUrl(){
      manual.current=previewScene(new URLSearchParams(window.location.search).get("scene"));
      if(manual.current)setView(manual.current);
      else void check();
    }
    refresh.current=check;
    followUrl();
    const timer=setInterval(check,60000);
    document.addEventListener("visibilitychange",check);
    window.addEventListener("popstate",followUrl);
    return ()=>{
      closed=true;clearInterval(timer);
      document.removeEventListener("visibilitychange",check);
      window.removeEventListener("popstate",followUrl);
    };
  },[bridge]);
  return {view,choose};
}
