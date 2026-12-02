import {parentPort,workerData} from 'node:worker_threads';
import {execute,scenarioConfigurations,simulationSession} from '../src/core/simulation.ts';
import type {LaboratoryState} from '../src/core/activity.ts';

const port=parentPort!;
const configuration=scenarioConfigurations(workerData.params,workerData.pRange,workerData.qRange).find(c=>c.id===workerData.scenario)!;
let experimentId:string=workerData.experimentId,delay=workerData.autoStart?180:450,state:LaboratoryState['state']='paused',timer:ReturnType<typeof setTimeout>|undefined;
const create=()=>simulationSession(configuration.p,configuration.p.seed,configuration.seeding,true,undefined,workerData.params.initial,{experimentId,scenario:configuration.id,observe:event=>port.postMessage({type:'simulation-event',event})});
let session=create();
const current=():LaboratoryState=>({state,scenario:configuration.id,week:session.week,delay});
const publish=()=>port.postMessage({type:'laboratory-state',experimentId,laboratory:current()});
const clear=()=>{if(timer)clearTimeout(timer);timer=undefined;};
const compare=()=>{clear();state='statistics';publish();try{const result=execute(workerData.params,workerData.pRange,workerData.qRange,(current,total,label,ensemble)=>port.postMessage({type:'progress',current,total,label,ensemble}),{experimentId,observe:()=>{}},{scenario:configuration.id,run:session.result()});port.postMessage({type:'result',result});}catch(e){port.postMessage({type:'error',error:e instanceof Error?e.message:'Comparison failed'});}};
const advance=()=>{session.step();if(session.complete)state='representative-complete';publish();if(session.complete&&workerData.autoStart)compare();};
const schedule=()=>{clear();if(state==='running')timer=setTimeout(()=>{try{advance();schedule();}catch(e){port.postMessage({type:'error',error:e instanceof Error?e.message:'Weekly calculation failed'});}},delay);};
publish();
port.on('message',(m:{id:string;command:string;delay?:number;experimentId:string})=>{
  try{
    if(m.experimentId!==experimentId)throw Error('This control belongs to an earlier experiment. Refresh the laboratory.');
    if(state==='statistics')throw Error('Repeated statistical calculations run automatically. Cancel to stop them.');
    if(m.command==='pause'){clear();if(!session.complete)state='paused';}
    else if(m.command==='resume'){if(session.complete)throw Error('Reset or run a new experiment.');state='running';schedule();}
    else if(m.command==='step'){if(session.complete)throw Error('All simulation weeks are complete.');clear();state='paused';advance();}
    else if(m.command==='speed'){delay=m.delay!;schedule();}
    else if(m.command==='reset'){
      clear();experimentId=crypto.randomUUID();state='paused';port.postMessage({type:'laboratory-reset',experimentId});session=create();
    }
    else if(m.command==='compare'){
      if(!session.complete)throw Error('Complete the representative experiment before comparing repeated runs.');
      clear();state='statistics';publish();
    }else throw Error('Unsupported laboratory control.');
    publish();port.postMessage({type:'control-ack',id:m.id,laboratory:current(),experimentId});
    if(m.command==='compare')compare();
  }catch(e){port.postMessage({type:state==='statistics'?'error':'control-error',id:m.id,error:e instanceof Error?e.message:'Control failed'});}
});

if(workerData.autoStart){state='running';publish();schedule();}
