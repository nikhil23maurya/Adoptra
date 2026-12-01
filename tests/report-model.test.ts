import test from 'node:test';
import assert from 'node:assert/strict';
import {newProject,demoCompanies} from '../server/demo.ts';
import {sampleResearch,methodologySources} from '../server/research.ts';
import {execute} from '../src/core/simulation.ts';
import {defaultParams} from '../src/core/types.ts';
import {buildReportModel} from '../src/report-model.ts';
import {makeReport} from '../server/report.ts';

function completed(patch:Record<string,unknown>={}){
 const company={...demoCompanies[0],...patch} as typeof demoCompanies[0];
 const project=newProject(company);project.research=sampleResearch(company);
 const result=execute({...defaultParams,p:.004,q:.1,n:300,repetitions:4,weeks:26,market:company.market});
 result.context={company:project.company,research:project.research,calibration:null,documents:[],observations:[]};
 result.finalizedAt=new Date().toISOString();project.history=[result];
 return {project,result};
}
test('report model flags placeholder inputs and ranks gaps by priority',()=>{
 const {project,result}=completed({marketBasis:'placeholder',audience:'Not sure yet',website:''});
 const m=buildReportModel(project,result);
 assert.equal(m.stages.length,6);
 assert(m.readiness.every(r=>r.score>=0&&r.score<=100&&r.passed<=r.total));
 const rank={High:0,Medium:1,Low:2};
 assert.deepEqual(m.gaps.map(g=>rank[g.priority]),[...m.gaps.map(g=>rank[g.priority])].sort((a,b)=>a-b));
 assert(m.gaps.some(g=>g.priority==='High'&&g.area==='Audience size'));
 assert(m.gaps.some(g=>g.area==='Customer records'));
 assert(m.stages.find(s=>s.id==='data')!.needs.length>0);
 assert.equal(m.strategies.find(s=>s.id==='baseline')!.deltaFinal,0);
});
test('report model reflects provided audience size and PDF renders as a short typeset report',async()=>{
 const {project,result}=completed({marketBasis:'provided',market:5000});
 const m=buildReportModel(project,result);
 assert(!m.gaps.some(g=>g.area==='Audience size'));
 const pdf=await makeReport(project,result);
 assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
 const text=pdf.toString('latin1');
 assert(/LMRoman|LMSans/.test(text),'Latin Modern fonts are embedded');
 const pages=(text.match(/\/Type\s*\/Page[^s]/g)??[]).length;
 assert(pages>=3&&pages<=6,`expected a short report, got ${pages} pages`);
 assert(methodologySources.length>0);
});
