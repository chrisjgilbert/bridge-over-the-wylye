export const dynamic = "force-dynamic";
import {getBoard} from "../../../server/board";

export async function GET(){
  return Response.json(await getBoard(),{headers:{"Cache-Control":"private, max-age=10"}});
}
