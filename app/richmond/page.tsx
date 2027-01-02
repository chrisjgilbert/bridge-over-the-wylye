import type {Metadata} from "next";
import {BridgeBoard} from "../../components/BridgeBoard";

export const metadata:Metadata={
  title:"The Bridge Over the River Thames · Richmond",
  description:"Watch the next trains cross Richmond Railway Bridge and find a good time for a walk by the Thames.",
  manifest:"/richmond.webmanifest",
  appleWebApp:{capable:true,title:"Richmond Trains",statusBarStyle:"default"}
};

export default function Richmond(){
  return <BridgeBoard bridge="richmond"/>;
}
