import {z} from 'zod';
import type {Company} from './types.ts';
export const websiteFields=['name','product','industry','description','audience','geography','problem','businessModel','channels','competitors','context'] as const;
export type WebsiteField=typeof websiteFields[number];
export const fieldLimits:Record<WebsiteField,number>={name:120,product:160,industry:120,description:5000,audience:500,geography:160,problem:3000,businessModel:3000,channels:3000,competitors:3000,context:5000};
export type WebsitePage={url:string;title:string;text:string;sha256:string};
export type WebsiteProposal={field:WebsiteField;value:string;sourceUrl:string;quote:string};
export type WebsiteIntake={jobId:string;website:string;retrievedAt:string;pages:WebsitePage[];fields:WebsiteProposal[];limitations:string[]};
export function clearWebsiteSuggestions(company:Company,suggestions:Record<string,string>,dirty:ReadonlySet<WebsiteField>):Company{
  const next={...company};for(const field of websiteFields)if(!dirty.has(field)&&suggestions[field]!==undefined&&company[field]===suggestions[field])next[field]=field==='industry'?'Other':'';return next;
}
export const websiteProposalSchema=z.object({field:z.enum(websiteFields),value:z.string().trim().min(2).max(5000),sourceUrl:z.string().max(1000),quote:z.string().trim().min(2).max(1000)}).superRefine((value,ctx)=>{if(value.value.length>fieldLimits[value.field])ctx.addIssue({code:'custom',message:'Extracted field exceeds its supported length.'});});
const extractedValueSchema=z.object({value:z.string().trim().min(2).max(5000),sourceUrl:z.string().max(1000),quote:z.string().trim().min(2).max(1000)}).strict().nullable();
export const websiteExtractionSchema=z.object({fields:z.object(Object.fromEntries(websiteFields.map(field=>[field,extractedValueSchema]))).strict(),limitations:z.array(z.string().max(500)).max(12)}).strict();
export function normalizeIntakeUrl(raw:string):string{
  const value=raw.trim();if(!value||value.length>300||/\s/.test(value))throw Error('Enter a public business website.');
  const url=new URL(/^[a-z][a-z0-9+.-]*:/i.test(value)?value:'https://'+value);
  const host=url.hostname.toLowerCase();
  if(url.protocol!=='https:'||url.username||url.password||url.port||!host.includes('.')||host.includes(':')||/^\d+(?:\.\d+){3}$/.test(host)||/(?:^|\.)(?:localhost|local|internal|test|invalid|onion)$/.test(host)||host.endsWith('.'))throw Error('Use a public HTTPS domain without credentials or a custom port.');
  url.search='';url.hash='';return url.toString();
}
