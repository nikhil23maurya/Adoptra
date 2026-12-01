import { simulate,defaultParams } from './core/simulation.ts';
self.onmessage=(event:MessageEvent)=>{try{self.postMessage({run:simulate({...defaultParams,...event.data.params},event.data.seed??2026,'random',true)});}catch(error){self.postMessage({error:error instanceof Error?error.message:'Simulation failed'});}};
