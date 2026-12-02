import {z} from 'zod';
export const objectives={launch:'Launch my product',first:'Acquire my first customers',grow:'Grow my customer base',budget:'Plan my marketing budget',target:'Reach a customer target',compare:'Compare growth strategies'};
export const currencies=['INR','USD','EUR','GBP','JPY'] as const;
const money=z.number().int().min(0).max(1e12);
export const channelSchema=z.object({
  currency:z.enum(currencies).default('INR'),id:z.string().min(1).max(80),name:z.string().min(2).max(100),basis:z.enum(['business-data','source','assumption']),
  historicalSpendMinor:money.optional(),historicalCustomers:z.number().int().min(0).max(1e8).optional(),
  cacLowMinor:money.positive().optional(),cacHighMinor:money.positive().optional(),capacity:z.number().int().positive().max(1e8).optional(),
  weeks:z.number().int().min(1).max(156),customerKind:z.enum(['adopters','paying']).default('adopters'),
  sourceUrl:z.string().max(1000).optional(),responseReviewed:z.boolean().default(false),
  minimumMinor:money.default(0),maximumMinor:money.optional(),
}).superRefine((c,ctx)=>{
  if(c.cacLowMinor!==undefined&&c.cacHighMinor!==undefined&&c.cacLowMinor>c.cacHighMinor)ctx.addIssue({code:'custom',message:'Acquisition cost bounds must increase.'});
  if(c.maximumMinor!==undefined&&c.minimumMinor>c.maximumMinor)ctx.addIssue({code:'custom',message:'Channel minimum exceeds its maximum.'});
  if(c.historicalCustomers!==undefined&&c.capacity!==undefined&&c.historicalCustomers>=c.capacity)ctx.addIssue({code:'custom',message:'Response capacity must exceed the historical acquired count.'});
});
export const decisionSchema=z.object({
  objective:z.enum(['launch','first','grow','budget','target','compare']).default('launch'),
  currency:z.enum(currencies).default('INR'),budgetMinor:money.nullable().default(null),
  budgetKind:z.enum(['marketing','capital']).default('marketing'),operationalReserveMinor:money.nullable().default(null),
  horizonWeeks:z.number().int().min(1).max(156).default(26),
  targetCustomers:z.number().int().min(1).max(1e9).nullable().default(null),targetKind:z.enum(['adopters','paying']).default('adopters'),
  paidConversion:z.number().min(0).max(1).nullable().default(null),
  priceMinor:money.nullable().default(null),pricePeriod:z.enum(['month','one-time','unspecified']).default('unspecified'),contributionMargin:z.number().min(0).max(1).nullable().default(null),
  operationalCapacity:z.number().int().positive().nullable().default(null),
  preferredChannels:z.array(z.string().trim().min(2).max(100)).max(8).default([]),channels:z.array(channelSchema).max(12).default([]),
}).superRefine((v,ctx)=>{
  if(v.budgetMinor!==null&&v.operationalReserveMinor!==null&&v.operationalReserveMinor>v.budgetMinor)ctx.addIssue({code:'custom',message:'Operational reserve exceeds total capital.'});
  if(v.budgetKind==='marketing'&&v.operationalReserveMinor!==null)ctx.addIssue({code:'custom',message:'Operational reserve applies to total capital, not a marketing-only budget.'});
  if(new Set(v.channels.map(c=>c.id)).size!==v.channels.length)ctx.addIssue({code:'custom',message:'Channel IDs must be unique.'});
});
export type DecisionInputs=z.infer<typeof decisionSchema>;
export type ChannelInputs=z.infer<typeof channelSchema>;
export const defaultDecision=():DecisionInputs=>decisionSchema.parse({});
export function minorDigits(currency:DecisionInputs['currency']){return currency==='JPY'?0:2;}
export function parseAmount(value:string,currency:DecisionInputs['currency']):number|null{
  if(!value.trim())return null;
  const digits=minorDigits(currency),match=value.trim().match(/^(\d+)(?:\.(\d+))?$/);
  if(!match||(match[2]?.length??0)>digits)throw Error(`Use a non-negative amount with at most ${digits} decimal places.`);
  const number=BigInt(match[1])*BigInt(10**digits)+BigInt((match[2]??'').padEnd(digits,'0')||'0');
  if(number>1000000000000n)throw Error('Amount exceeds the supported planning limit.');return Number(number);
}
export const amountValue=(minor:number|null,currency:DecisionInputs['currency'])=>minor===null?'':(minor/10**minorDigits(currency)).toFixed(minorDigits(currency));
export const formatMoney=(minor:number,currency:DecisionInputs['currency'])=>new Intl.NumberFormat('en-IN',{style:'currency',currency,minimumFractionDigits:0,maximumFractionDigits:minorDigits(currency)}).format(minor/10**minorDigits(currency));
