import {EventEmitter} from 'node:events';
import type {Response} from 'express';
import type {Activity,Job} from '../src/core/activity.ts';
export function jobStream(){
  const events=new EventEmitter();events.setMaxListeners(100);
  const controls=new Map<string,()=>void>();
  const latest=new Map<string,Job>();
  return {
    latest(id:string){return latest.get(id);},
    control(id:string,cancel:()=>void){controls.set(id,cancel);},
    cancel(id:string){const fn=controls.get(id);if(!fn)return false;fn();return true;},
    activity(job:Job,input:Omit<Activity,'at'>){job.activities??=[];const old=job.activities.findIndex(a=>a.id===input.id);const value={...input,at:new Date().toISOString()};if(old>=0)job.activities[old]=value;else job.activities.push(value);if(job.activities.length>160)job.activities=job.activities.slice(-160);},
    publish(job:Job){if(job.status!=='running'){job.endedAt??=new Date().toISOString();controls.delete(job.id);latest.delete(job.id);}else latest.set(job.id,job);events.emit(job.id,job);},
    subscribe(job:Job,res:Response){
      res.set({'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive','X-Accel-Buffering':'no'});res.flushHeaders();
      let closed=false,pending:Job|undefined,timer:ReturnType<typeof setTimeout>|undefined;
      const send=(value:Job)=>{if(closed)return;res.write(`event: snapshot\ndata: ${JSON.stringify(value)}\n\n`);if(value.status!=='running')res.end();};
      const listener=(value:Job)=>{pending=value;if(value.status!=='running'){if(timer)clearTimeout(timer);send(value);}else if(!timer)timer=setTimeout(()=>{timer=undefined;if(pending)send(pending);},80);};
      events.on(job.id,listener);send(job);const heartbeat=setInterval(()=>{if(!closed)res.write(': keep-alive\n\n');},15000);
      res.on('close',()=>{closed=true;clearInterval(heartbeat);if(timer)clearTimeout(timer);events.off(job.id,listener);});
    }
  };
}
