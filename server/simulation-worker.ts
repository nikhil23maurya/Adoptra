import { parentPort,workerData } from 'node:worker_threads';
import { execute } from '../src/core/simulation.ts';
try {const result=execute(workerData.params,workerData.pRange,workerData.qRange,(current,total,label,ensemble)=>parentPort?.postMessage({type:'progress',current,total,label,ensemble}),{experimentId:workerData.experimentId,observe:event=>parentPort?.postMessage({type:'simulation-event',event})});parentPort?.postMessage({type:'result',result});}catch(error){parentPort?.postMessage({type:'error',error:error instanceof Error?error.message:'Simulation failed'});}
