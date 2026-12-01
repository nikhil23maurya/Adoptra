import { parentPort,workerData } from 'node:worker_threads';
import { execute } from '../src/core/simulation.ts';
// Only the representative run is paced. All repetitions run at full speed.
// Gate values: 0 paused, 1 continuous, 2 one week. Index 1 permits comparisons.
const gate=workerData.gate?new Int32Array(workerData.gate as SharedArrayBuffer):undefined;
function awaitWeek(){
 if(!gate)return;
 for(;;){
  const mode=Atomics.load(gate,0);
  if(mode===2&&Atomics.compareExchange(gate,0,2,0)===2)return;
  if(mode===1){const wake=Atomics.wait(gate,0,1,450);if(wake==='timed-out'&&Atomics.load(gate,0)===1)return;}
  else if(mode===0){parentPort?.postMessage({type:'execution-paused'});Atomics.wait(gate,0,0);}
 }
}
try {
 const result=execute(workerData.params,workerData.pRange,workerData.qRange,(current,total,label,ensemble)=>parentPort?.postMessage({type:'progress',current,total,label,ensemble}),{experimentId:workerData.experimentId,observe:event=>{
 parentPort?.postMessage({type:'simulation-event',event});
 if(!gate)return;
 if(event.type==='population'||event.type==='week'&&event.week<workerData.params.weeks)awaitWeek();
 if(event.type==='representative-complete')while(Atomics.load(gate,1)===0)Atomics.wait(gate,1,0);
 }});
 parentPort?.postMessage({type:'result',result});
}catch(error){parentPort?.postMessage({type:'error',error:error instanceof Error?error.message:'Simulation failed'});}
