import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import type { Project } from '../src/core/types.ts';
export function openStore(directory:string) {
  mkdirSync(directory,{recursive:true});const db=new DatabaseSync(join(directory,'diffra.sqlite'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,password TEXT,is_demo INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),payload TEXT NOT NULL,updated_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS projects_owner ON projects(user_id);
    CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,project_id TEXT,action TEXT NOT NULL,at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,project_id TEXT NOT NULL,key TEXT NOT NULL,status TEXT NOT NULL,payload TEXT NOT NULL,UNIQUE(user_id,key));`);
  db.prepare("UPDATE jobs SET status='failed',payload=json_set(payload,'$.status','failed','$.error','Server restarted. Retry this operation.') WHERE status='running'").run();
  return {
    db,
    audit(user:string,action:string,project?:string) {db.prepare('INSERT INTO audit VALUES(?,?,?,?,?)').run(randomUUID(),user,project??null,action,new Date().toISOString());},
    get(user:string,id:string):Project|null {const row=db.prepare('SELECT payload FROM projects WHERE id=? AND user_id=?').get(id,user) as {payload:string}|undefined;return row?JSON.parse(row.payload):null;},
    list(user:string):Project[] {return (db.prepare('SELECT payload FROM projects WHERE user_id=? ORDER BY updated_at DESC').all(user) as {payload:string}[]).map(r=>JSON.parse(r.payload));},
    save(user:string,p:Project) {p.updatedAt=new Date().toISOString();db.prepare('INSERT INTO projects VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at WHERE projects.user_id=excluded.user_id').run(p.id,user,JSON.stringify(p),p.updatedAt);},
    close(){db.close();}
  };
}
export type Store=ReturnType<typeof openStore>;
export const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
