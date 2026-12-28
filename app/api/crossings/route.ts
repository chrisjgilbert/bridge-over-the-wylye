export const dynamic = "force-dynamic";
import {getBoard} from "../../../server/board";
import {boardCacheMs,dayKey,plusDays} from "../../../lib/rail";

export async function GET(request:Request){
  const date=new URL(request.url).searchParams.get("date")||undefined;
  const today=dayKey(Date.now());
  if(date && !Array.from({length:7},(_,i)=>plusDays(today,i+1)).includes(date))
    return new Response(null,{status:400});
  try{
    const board=await getBoard(date);
    const remaining=Math.max(0,Math.floor((board.checked+boardCacheMs(board)-Date.now())/1000));
    const seconds=date?300:board.freight==="detailed"?remaining:10;
    return Response.json(board,{headers:{"Cache-Control":"public, max-age="+seconds}});
  }catch{return new Response(null,{status:503})}
}
