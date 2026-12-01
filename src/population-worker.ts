import {buildPopulation} from './core/population.ts';
self.onmessage=(event:MessageEvent)=>{try{const {params,seed,seeding,baselineInitial,saved}=event.data;self.postMessage({population:buildPopulation(params,seed,seeding,baselineInitial,saved)});}catch(e){self.postMessage({error:e instanceof Error?e.message:'Population preparation failed.'});}};
