import test from 'node:test';
import assert from 'node:assert/strict';
import {composeContext,normalizeWebsite,parseGithubRepo,splitContext} from '../src/components/onboarding-artifacts.ts';

test('website is normalised and validated',()=>{
 assert.deepEqual(normalizeWebsite('example.com'),{state:'valid',value:'https://example.com'});
 assert.deepEqual(normalizeWebsite(' https://Example.com/app/ '),{state:'valid',value:'https://example.com/app'});
 assert.equal(normalizeWebsite('').state,'empty');
 for(const bad of['localhost','http://10.0.0.1','ftp://example.com','exa mple.com','https://user:pw@example.com','https://example.com:8080'])assert.equal(normalizeWebsite(bad).state,'invalid',bad);
});
test('github links parse to owner/repo with optional branch and path',()=>{
 const ok=(raw:string)=>{const r=parseGithubRepo(raw);assert.equal(r.state,'valid',raw);return r.state==='valid'?r.value:null!;};
 assert.equal(ok('nikhil23maurya/Adoptra').url,'https://github.com/nikhil23maurya/Adoptra');
 assert.equal(ok('https://github.com/a/b.git').repo,'b');
 assert.equal(ok('git@github.com:a/b.git').owner,'a');
 const tree=ok('github.com/a/b/tree/dev/src/app');assert.equal(tree.branch,'dev');assert.equal(tree.path,'src/app');
 for(const bad of['a','https://gitlab.com/a/b','github.com/a','-bad/repo','a/..'])assert.equal(parseGithubRepo(bad).state,'invalid',bad);
});
test('context round-trips the repository line',()=>{
 const repo={url:'https://github.com/a/b',branch:'main',path:'src'};
 const text=composeContext(repo,'Pricing is per seat.');
 assert.equal(text,'GitHub repository: https://github.com/a/b (branch: main; path: src)\n\nPricing is per seat.');
 assert.deepEqual(splitContext(text),{url:'https://github.com/a/b',branch:'main',path:'src',rest:'Pricing is per seat.'});
 assert.equal(composeContext(null,text),'Pricing is per seat.');
 assert.equal(composeContext({url:'https://github.com/a/b'},'').trim(),'GitHub repository: https://github.com/a/b');
 assert.equal(splitContext('plain').rest,'plain');
});
