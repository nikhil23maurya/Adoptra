import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openStore} from '../server/store.ts';
import {recoverInterruptedJobs} from '../server/recover-jobs.ts';
test('cold restart fails orphaned operations without altering completed experiments or completed job records',()=>{
  const directory=mkdtempSync(join(tmpdir(),'adoptra-recovery-')),store=openStore(directory);
  try{
    store.db.prepare('INSERT INTO users VALUES(?,?,?,?,0,?)').run('qa-owner','qa@example.invalid','QA owner','fixture-password-hash',new Date().toISOString());
    const insert=store.db.prepare('INSERT INTO jobs VALUES(?,?,?,?,?,?)'),active={id:'interrupted',projectId:'qa-project',kind:'simulation',status:'running',stage:0,completed:[],message:'Computing',activities:[{id:'step',kind:'stage',state:'running',title:'Computation',at:new Date().toISOString()}]},complete={id:'completed',status:'complete',resultId:'saved-result'};
    insert.run(active.id,'qa-owner','qa-project',crypto.randomUUID(),'running',JSON.stringify(active));insert.run(complete.id,'qa-owner','qa-project',crypto.randomUUID(),'complete',JSON.stringify(complete));
    assert.equal(recoverInterruptedJobs(store),1);const row=store.db.prepare('SELECT status,payload FROM jobs WHERE id=?').get(active.id) as {status:string;payload:string};assert.equal(row.status,'failed');assert.equal(JSON.parse(row.payload).activities[0].state,'failed');assert.match(JSON.parse(row.payload).error,/server restarted/);assert.deepEqual(JSON.parse((store.db.prepare('SELECT payload FROM jobs WHERE id=?').get(complete.id) as {payload:string}).payload),complete);assert.equal(recoverInterruptedJobs(store),0);
  }finally{store.close();rmSync(directory,{recursive:true,force:true});}
});
