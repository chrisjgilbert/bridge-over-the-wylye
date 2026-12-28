import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import type {DatabaseSync} from "node:sqlite";
import type {Query} from "../server/book";

let db:DatabaseSync|undefined;
export const query:Query=async <T>(sql:string,...values:(string|number)[])=>{
  if(!db){
    const sqlite=process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
    const connection=new sqlite.DatabaseSync(process.env.WYLYE_DB||resolve(".wylye.sqlite"));
    try{
      connection.exec("PRAGMA busy_timeout=4000; BEGIN IMMEDIATE");
      if(!connection.prepare("PRAGMA user_version").get()?.user_version){
        connection.exec(readFileSync(resolve("drizzle/0000_gray_charles_xavier.sql"),"utf8"));
        connection.exec("PRAGMA user_version=1");
      }
      connection.exec("COMMIT");
      db=connection;
    }catch(error){
      connection.close();
      throw error;
    }
  }
  return db.prepare(sql).all(...values) as T[];
};
