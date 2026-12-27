import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={
  title:"The Bridge Over the River Wylye",
  description:"Watch the next passenger trains approach Sherrington Viaduct from Warminster and Salisbury.",
  icons:{icon:"/favicon.svg"}
};
export default function Root({children}:{children:React.ReactNode}){
  return <html lang="en-GB"><body>{children}</body></html>;
}
