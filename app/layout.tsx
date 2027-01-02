import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./bridges.css";
export const viewport:Viewport={themeColor:"#0b213c",width:"device-width",initialScale:1};
export const metadata:Metadata={
  title:"The Bridge Over the River Wylye",
  description:"Watch trains approach Sherrington Viaduct and plan a riverside walk with the illustrated timetable.",
  manifest:"/wylye.webmanifest",
  appleWebApp:{capable:true,title:"Wylye Trains",statusBarStyle:"default"},
  icons:{icon:"/favicon.svg",apple:{url:"/apple-touch-icon.png",sizes:"180x180",type:"image/png"}}
};
export default function Root({children}:{children:React.ReactNode}){
  return <html lang="en-GB"><body>{children}</body></html>;
}
