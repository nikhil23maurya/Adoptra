export type DisplayPreferences={researchTools:boolean};
export const displayPreferenceKey='diffra:display:v1';
type PreferenceStorage=Pick<Storage,'getItem'|'setItem'>;
function browserStorage():PreferenceStorage|undefined{try{return typeof window==='undefined'?undefined:window.localStorage;}catch{return undefined;}}
export function readDisplayPreferences(storage:PreferenceStorage|undefined=browserStorage()):DisplayPreferences{
 try{const value=JSON.parse(storage?.getItem(displayPreferenceKey)??'null');return {researchTools:value?.version===1&&value.researchTools===true};}catch{return {researchTools:false};}
}
export function saveDisplayPreferences(preferences:DisplayPreferences,storage:PreferenceStorage|undefined=browserStorage()):void{
 try{storage?.setItem(displayPreferenceKey,JSON.stringify({version:1,researchTools:preferences.researchTools===true}));}catch{/* Display preferences are optional when browser storage is unavailable. */}
}
