import type {openStore} from './store.ts';
import type {Job} from '../src/core/activity.ts';
// Single-instance startup has no surviving workers or provider controllers.
export function recoverInterruptedJobs(store:ReturnType<typeof openStore>){
  const rows=store.db.prepare("SELECT id,user_id,project_id,payload FROM jobs WHERE status='running'").all() as {id:string;user_id:string;project_id:string;payload:string}[];
  for(const row of rows){
    const job=JSON.parse(row.payload) as Job;job.status='failed';job.endedAt=new Date().toISOString();job.error='The server restarted during this operation. Saved business details and completed experiments are preserved. Retry this step.';
    for(const entry of job.activities??[])if(entry.state==='running')entry.state='failed';
    store.db.prepare("UPDATE jobs SET status='failed',payload=? WHERE id=? AND status='running'").run(JSON.stringify(job),row.id);store.audit(row.user_id,'OPERATION_INTERRUPTED',row.project_id);
  }
  return rows.length;
}
