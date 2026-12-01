import { writeFileSync,mkdirSync,readFileSync } from 'node:fs';
import { newProject,demoCompanies } from '../server/demo.ts';
import { parseDocument } from '../server/documents.ts';
import { calibrate } from '../src/core/calibration.ts';
import { sampleResearch } from '../server/research.ts';
import { execute } from '../src/core/simulation.ts';
import { makeReport } from '../server/report.ts';
mkdirSync('output',{recursive:true});
for(const company of demoCompanies){const project=newProject(company);project.research=sampleResearch(company);project.reviewed=true;if(company.type==='existing'){project.documents=[await parseDocument('payline-synthetic-weekly.csv',readFileSync('samples/payline-synthetic-weekly.csv'),company.market)];project.observations=project.documents[0].observations;project.calibration=calibrate(project.observations,company.market);project.params={...project.params,p:project.calibration!.p,q:project.calibration!.q,initial:Math.round(project.observations.at(-1)!.cumulative/company.market*project.params.n)};}const result=execute(project.params,project.calibration?.pRange??project.research.pRange,project.calibration?.qRange??project.research.qRange);result.context=structuredClone({company:project.company,research:project.research,calibration:project.calibration,documents:project.documents,observations:project.observations});writeFileSync(`output/${company.type==='existing'?'payline':'forma-ai'}-adoption-report.pdf`,await makeReport(project,result));writeFileSync(`output/${company.type==='existing'?'payline':'forma-ai'}-demo-results.json`,JSON.stringify(result));console.log(`${company.name}: 30 runs per scenario, report generated.`);}
