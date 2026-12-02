import type {Params,Project} from './types.ts';
/** One sensitivity transformation shared by the displayed inputs and the server. */
export function sensitivityRanges(project:Project,params:Params){
  const c=project.calibration,r=project.research;
  if(!r)throw Error('Research is required for model inputs.');
  const scale=(range:[number,number],value:number,original:number):[number,number]=>original>0?[Math.min(value,range[0]*value/original),Math.min(1,Math.max(value,range[1]*value/original))]:[value,value];
  return {pRange:scale(c?.pRange??r.pRange,params.p,c?.p??(r.pRange[0]+r.pRange[1])/2),qRange:scale(c?.qRange??r.qRange,params.q,c?.q??(r.qRange[0]+r.qRange[1])/2)};
}
