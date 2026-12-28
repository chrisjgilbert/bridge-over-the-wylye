import {query} from "../../../server/storage";
import {issue,readBook,remove,totals} from "../../../server/book";
import {getBoard} from "../../../server/board";
import {getWeather} from "../../../server/weather";
import {localSeason} from "../../../lib/landscape";
import {nickname,pageSize,resolveTicket} from "../../../lib/stamps";

export const dynamic="force-dynamic";
function reply(value:unknown,status=200,cookie?:string){
  const headers=new Headers({"Cache-Control":"private, no-store","Vary":"Cookie"});
  if(cookie)headers.set("Set-Cookie",cookie);
  return Response.json(value,{status,headers});
}
const unavailable=()=>reply({error:"The book is unavailable. Please try again."},503);

// No account or name grants editing rights. Only the original browser
// holds the random undo key. Never return it (or its digest) in the book.
function key(request:Request){
  return request.headers.get("cookie")?.match(/(?:^|;\s*)wylye_stamp=([a-f0-9-]{36})(?:;|$)/)?.[1];
}
async function digest(secret:string){
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(secret));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
}
export async function GET(request:Request){
  const url=new URL(request.url);
  try{
    if(url.searchParams.has("totals"))return reply(await totals(query));
    const before=Number(url.searchParams.get("before")||Number.MAX_SAFE_INTEGER);
    if(!Number.isSafeInteger(before)||before<1)return reply({error:"Invalid page"},400);
    const existing=key(request), secret=existing||crypto.randomUUID();
    const secure=url.protocol==="https:"?"; Secure":"";
    return reply(await readBook(query,await digest(secret),before,pageSize),200,
      existing?undefined:"wylye_stamp="+secret+"; Path=/api/stamps; SameSite=Strict; HttpOnly; Max-Age=31536000"+secure);
  }catch{return unavailable()}
}

export async function POST(request:Request){
  const origin=request.headers.get("origin"), site=request.headers.get("sec-fetch-site");
  if(!origin || (site ? site!=="same-origin" : origin!==new URL(request.url).origin) ||
    request.headers.get("content-type")?.split(";")[0]!=="application/json")
    return reply({error:"Open the stamp book on this site first."},403);
  const secret=key(request);
  if(!secret)return reply({error:"Allow site cookies and reopen the book so you can undo your stamp."},403);
  if(Number(request.headers.get("content-length"))>1024)return reply({error:"Invalid stamp."},400);
  const body=await request.text();
  let input;
  try{if(body.length<=1024)input=JSON.parse(body)}catch{}
  if(!input || typeof input!=="object")return reply({error:"Invalid stamp."},400);
  try{
    const device=await digest(secret);
    if(input.action==="remove" && Number.isSafeInteger(input.number)){
      return await remove(query,device,input.number)?reply({ok:true}):reply({error:"This stamp cannot be removed on this device."},403);
    }
    const spotter=nickname(input.nickname);
    if(!spotter || input.action!=="stamp")return reply({error:"Choose one nickname, up to 16 letters."},400);
    const board=typeof input.id==="string"?await getBoard():null;
    const now=Date.now(),ticket=resolveTicket(input,board,now);
    if(!ticket)return reply({error:"This train is no longer listed. Try adding it by hand."},409);
    const {at}=ticket.details;
    const sky=Math.abs(now-at)<15*60000?(await getWeather()).weather?.sky:undefined;
    const result=await issue(query,device,spotter,ticket.journey,
      {...ticket.details,season:localSeason(at),sky},now);
    if(result.stamp)return reply(result.stamp,201);
    return result.error==="already"
      ?reply({error:"That nickname has already stamped this train."},409)
      :reply({error:"The book is busy. Try again in ten minutes."},429);
  }catch{return unavailable()}
}
