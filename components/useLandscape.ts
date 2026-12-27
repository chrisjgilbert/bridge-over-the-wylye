"use client";
import {useEffect, useState} from "react";
import {automaticScene, previewScene, type Landscape, type Weather} from "../lib/landscape";

export function useLandscape(){
  const [view,setView]=useState<Landscape|null>(null);
  useEffect(()=>{
    const preview=previewScene(new URLSearchParams(window.location.search).get("scene"));
    if(preview){setView(preview);return}
    let weather:Weather|null=null,closed=false,busy=false,next=0;
    function paint(){
      if(closed)return;
      const v=automaticScene(Date.now(),weather);
      setView(old=>old && old.season===v.season && old.sky===v.sky && old.report===v.report &&
        old.night===v.night ? old : v);
    }
    async function check(){
      if(document.hidden || closed)return;
      paint();
      if(busy || Date.now()<next)return;
      busy=true;
      try{
        const res=await fetch("/api/weather",{signal:AbortSignal.timeout(10500)});
        if(res.ok)weather=(await res.json() as {weather:Weather|null}).weather;
      }catch{/* Keep a recent report until it expires. */}
      busy=false;
      next=weather && weather.at+3600000>Date.now() ? Math.min(weather.at+3600000,Date.now()+15*60000) : Date.now()+5*60000;
      paint();
    }
    void check();
    const timer=setInterval(check,60000);
    document.addEventListener("visibilitychange",check);
    return ()=>{closed=true;clearInterval(timer);document.removeEventListener("visibilitychange",check)};
  },[]);
  return view;
}
