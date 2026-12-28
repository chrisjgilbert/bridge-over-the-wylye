import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={
  title:"The Bridge Over the River Wylye",
  description:"Watch trains approach Sherrington Viaduct and plan a riverside walk with the illustrated timetable.",
  icons:{icon:"/favicon.svg"}
};
export default function Root({children}:{children:React.ReactNode}){
  return <html lang="en-GB"><body>{children}</body></html>;
}
