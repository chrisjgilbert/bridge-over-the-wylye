export const dynamic = "force-dynamic";
import {getWeather} from "../../../server/weather";
export async function GET(request:Request){
  const bridge=new URL(request.url).searchParams.get("bridge")??"wylye";
  if(bridge!=="wylye" && bridge!=="richmond")return new Response(null,{status:400});
  const {weather,ttl}=await getWeather(bridge);
  return Response.json({weather},{headers:{"Cache-Control":"public, max-age="+Math.min(120,ttl)+", s-maxage="+ttl}});
}
