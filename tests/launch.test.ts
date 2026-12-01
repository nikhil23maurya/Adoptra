import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readDisplayPreferences,saveDisplayPreferences,displayPreferenceKey} from '../src/preferences.ts';
import {isLaunchProject} from '../src/business.ts';
import {newProject,demoCompanies} from '../server/demo.ts';
test('launch inventory excludes prepared fixtures without hiding real businesses with matching names',()=>{
 for(const company of demoCompanies)assert.equal(isLaunchProject(newProject(company)),false);
 const real=newProject({...demoCompanies[0],description:'Our own payment service with actual business records.',context:''});
 assert.equal(isLaunchProject(real),true);
 assert.equal(isLaunchProject({...real,company:{...real.company,context:'This entire business and its customer records are a demonstration example.'}}),false);
});
test('browser storage holds only the versioned display preference',()=>{
 const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};
 assert.equal(readDisplayPreferences(storage).researchTools,false);
 saveDisplayPreferences({researchTools:true},storage);
 assert.deepEqual(JSON.parse(values.get(displayPreferenceKey)!),{version:1,researchTools:true});
 assert.equal(readDisplayPreferences(storage).researchTools,true);
 assert.equal(values.size,1);
 values.set(displayPreferenceKey,'malformed');assert.equal(readDisplayPreferences(storage).researchTools,false);
 values.set(displayPreferenceKey,JSON.stringify({version:2,researchTools:true}));assert.equal(readDisplayPreferences(storage).researchTools,false);
});
test('disabled browser storage does not stop the account or analysis flow',()=>{
 const blocked={getItem:()=>{throw Error('Storage unavailable');},setItem:()=>{throw Error('Storage unavailable');}};
 assert.deepEqual(readDisplayPreferences(blocked),{researchTools:false});
 assert.doesNotThrow(()=>saveDisplayPreferences({researchTools:true},blocked));
});
