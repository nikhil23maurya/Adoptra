import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {parse} from 'dotenv';
const env=parse(readFileSync('.env')),secrets=Object.entries(env).filter(([k,v])=>/KEY|SECRET|TOKEN|PASSWORD/.test(k)&&v.length>12).map(([,v])=>v);
function files(dir:string):string[]{return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);}
for(const file of files('dist')){const bytes=readFileSync(file);if(secrets.some(value=>bytes.includes(Buffer.from(value))))throw Error('A configured secret was detected in the frontend build.');}
console.log('Frontend build contains no configured backend credentials.');
