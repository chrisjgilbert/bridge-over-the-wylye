export const dynamic = "force-dynamic";
import {getBoard,getRichmondBoard,richmondCacheMs} from "../../../server/board";
import {boardCacheMs,dayKey,plusDays} from "../../../lib/rail";

export async function GET(request:Request){
  const params=new URL(request.url).searchParams;
  const date=params.get("date")||undefined;
  const bridge=params.get("bridge")??"wylye";
  if(bridge!=="wylye" && (bridge!=="richmond" || date))return new Response(null,{status:400});
  const today=dayKey(Date.now());
  if(date && !Array.from({length:7},(_,i)=>plusDays(today,i+1)).includes(date))
    return new Response(null,{status:400});
  try{
    const richmond=bridge==="richmond";
    const board=richmond?await getRichmondBoard():await getBoard(date);
    const lifetime=richmond?richmondCacheMs:boardCacheMs(board);
    const remaining=Math.max(0,Math.floor((board.checked+lifetime-Date.now())/1000));
    const seconds=date?300:richmond||board.freight==="detailed"?remaining:10;
    return Response.json(board,{headers:{"Cache-Control":"public, max-age="+seconds}});
  }catch{return new Response(null,{status:503})}
}
