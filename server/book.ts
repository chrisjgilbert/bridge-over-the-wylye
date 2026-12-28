import type {Book,Details,Stamp} from "../lib/stamps";

export type Query=<T>(sql:string,...values:(string|number)[])=>Promise<T[]>;
type Row={number:number;nickname:string;details:string;mine:number};
const unpack=(row:Row):Stamp=>({
  ...JSON.parse(row.details),number:row.number,nickname:row.nickname,mine:!!row.mine
});

export async function totals(sql:Query){
  const [count]=await sql<{total:number;trains:number}>(
    "SELECT count(*) total, count(DISTINCT journey) trains FROM stamps");
  return count;
}

export async function readBook(sql:Query,device:string,before:number,size:number):Promise<Book>{
  const rows=await sql<Row>(`SELECT number,nickname,details,device=? AS mine
    FROM stamps WHERE number<? ORDER BY number DESC LIMIT ?`,device,before,size+1);
  return {...await totals(sql),stamps:rows.slice(0,size).map(unpack),more:rows.length>size};
}

export async function issue(sql:Query,device:string,nickname:string,journey:string,details:Details,now:number){
  // One atomic insert handles double taps and concurrent submissions. Keep
  // both a per-browser limit and a ceiling across the whole public book.
  const folded=nickname.toLowerCase().normalize("NFC");
  const [row]=await sql<Row>(`INSERT INTO stamps (journey,nickname,folded,details,created,device)
    SELECT ?,?,?,?,?,?
    WHERE (SELECT count(*) FROM stamps WHERE device=? AND created>?) < 12
      AND (SELECT count(*) FROM stamps WHERE created>?) < 80
    ON CONFLICT(journey,folded) DO NOTHING
    RETURNING number,nickname,details,1 AS mine`,
    journey,nickname,folded,JSON.stringify(details),now,device,device,now-600000,now-600000);
  if(row)return {stamp:unpack(row)};
  const [existing]=await sql<{number:number}>("SELECT number FROM stamps WHERE journey=? AND folded=?",journey,folded);
  return existing ? {error:"already"} : {error:"limit"};
}

export async function remove(sql:Query,device:string,number:number){
  const rows=await sql("DELETE FROM stamps WHERE number=? AND device=? RETURNING number",number,device);
  return rows.length===1;
}
