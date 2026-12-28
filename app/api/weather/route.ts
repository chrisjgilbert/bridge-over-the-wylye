export const dynamic = "force-dynamic";
import {getWeather} from "../../../server/weather";
export async function GET(){
  const {weather,ttl}=await getWeather();
  return Response.json({weather},{headers:{"Cache-Control":"public, max-age="+Math.min(120,ttl)+", s-maxage="+ttl}});
}
