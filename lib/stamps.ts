import type {Board,Crossing} from "./rail";
import type {Sky,Season} from "./landscape";

export const kinds=["Passenger train","Freight train","Steam train","Railtour","Engineering train","Other train"] as const;
export type Kind=typeof kinds[number];
export type Choice=Crossing & {side:number};
export type Details={
  at:number; side:number; kind:Kind; season:Season; sky?:Sky;
  dest?:string; operator?:string; trainClass?:string; coaches?:number;
};
export type Stamp=Details & {number:number;nickname:string;mine:boolean};
export type Book={total:number;trains:number;stamps:Stamp[];more:boolean};
export const pageSize=12;
export const eligible=(train:Crossing,now:number)=>train.source!=="demo" &&
  train.at<=now+90000 && train.at>=now-20*60000;

export function choices(board:Board|null,now:number):Choice[]{
  if(!board || Math.abs(now-board.checked)>=180000)return [];
  return board.tracks.flatMap((rows,side)=>[...(rows||[]),...(board.recent?.[side]||[])]
    .filter(t=>eligible(t,now)).map(t=>({...t,side})))
    .sort((a,b)=>b.at-a.at)
    .filter((t,i,list)=>list.findIndex(x=>x.side===t.side && x.id===t.id)===i);
}

export function nickname(value:unknown){
  if(typeof value!=="string")return null;
  const word=value.normalize("NFC").trim();
  if(!/^\p{L}{1,16}$/u.test(word))return null;
  return word;
}

export function resolveTicket(input:Record<string,unknown>,board:Board|null,now:number){
  if(typeof input.id==="string"){
    const t=choices(board,now).find(x=>x.id===input.id && x.side===input.side);
    if(!t)return null;
    const {at,side,dest,operator,trainClass,coaches}=t;
    return {journey:"rail:"+side+":"+t.id,details:{
      at,side,dest,operator,trainClass,coaches,kind:"Passenger train" as Kind
    }};
  }
  const {at,side,kind}=input;
  if(typeof at!=="number" || !Number.isSafeInteger(at) || at>now+30000 || now-at>61*60000 ||
    !kinds.includes(kind as Kind) || (side!==0 && side!==1 && side!==-1))return null;
  const minute=Math.floor(at/60000);
  return {journey:"manual:"+kind+":"+side+":"+minute,details:{at:minute*60000,side,kind:kind as Kind}};
}
