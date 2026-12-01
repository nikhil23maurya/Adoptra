import type {Project,Results} from './types.ts';
export const analysisRevision=(project:Project)=>project.analysisRevision??0;
export function invalidateAnalysis(project:Project){project.analysisRevision=analysisRevision(project)+1;project.currentResultId=null;}
export function currentResult(project:Project):Results|null{
  if(!project.currentResultId)return null;
  return project.history.find(r=>r.id===project.currentResultId&&r.analysisRevision===analysisRevision(project))??null;
}
export function isHistorical(project:Project,result:Results){return currentResult(project)?.id!==result.id;}
export function selectedResult(project:Project,id?:string){return id?project.history.find(r=>r.id===id)??null:currentResult(project);}
