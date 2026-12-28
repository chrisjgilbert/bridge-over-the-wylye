export const dynamic = "force-dynamic";
import {getBoard} from "../../../server/board";
import {dayKey,plusDays} from "../../../lib/rail";

export async function GET(request:Request){
  const date=new URL(request.url).searchParams.get("date")||undefined;
  const today=dayKey(Date.now());
  if(date && !Array.from({length:7},(_,i)=>plusDays(today,i+1)).includes(date))
    return new Response(null,{status:400});
  try{
    return Response.json(await getBoard(date),{headers:{"Cache-Control":date?"public, max-age=300":"public, max-age=10"}});
  }catch{return new Response(null,{status:503})}
}
