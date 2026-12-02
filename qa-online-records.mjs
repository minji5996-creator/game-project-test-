import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import handler,{validateRequest} from './api/academy.js';
import {normalizeSave,newPlayer} from './src/arcana-rules.js';

const runId=randomUUID(),token='ab'.repeat(32),report={stage:6,defeated:['moss','tide','ember','astral'],turns:24,rescues:0,herbs:3,sideDone:true};
assert.throws(()=>validateRequest({action:'register',runId,token,name:'<img>',element:'fire'}));
assert.throws(()=>validateRequest({action:'register',runId,token,name:' ',element:'fire'}));
assert.equal(validateRequest({action:'register',runId,token,name:' 별빛 마법사 ',element:'fire'}).params.p_name,'별빛 마법사');
assert.throws(()=>validateRequest({action:'submit',runId,token,report:{...report,stage:5}}));
assert.throws(()=>validateRequest({action:'submit',runId,token,report:{...report,turns:-1}}));
assert.throws(()=>validateRequest({action:'submit',runId,token:'wrong',report}));
assert.throws(()=>validateRequest({action:'submit',runId,token,report:{...report,defeated:['moss','moss','moss','moss']}}));
const input=validateRequest({action:'submit',runId,token,report:{...report,score:999999}});
assert.equal(input.params.p_report.score,undefined,'Client-provided score must never be forwarded');
const save=normalizeSave({version:1,stage:6,player:newPlayer(),record:{runId,token,registered:true,submitted:false,name:'별빛'},stats:{turns:24,rescues:1}});
assert.equal(save.record.token,token);assert.equal(save.stats.turns,24);assert.equal(normalizeSave({version:1,stage:0,player:newPlayer()}).record,null);

const originalFetch=globalThis.fetch,previousUrl=process.env.SUPABASE_URL,previousKey=process.env.SUPABASE_PUBLISHABLE_KEY;
function response(){return {headers:{},statusCode:200,setHeader(k,v){this.headers[k]=v;},status(c){this.statusCode=c;return this;},json(v){this.data=v;return this;}};}
try{
 process.env.SUPABASE_URL='https://example.supabase.co';process.env.SUPABASE_PUBLISHABLE_KEY='test-key';
 let calls=0;globalThis.fetch=async(url,options)=>{calls++;assert.match(url,/\/rpc\/lumia_submit_score$/);assert.equal(JSON.parse(options.body).p_token,token);return {ok:true,json:async()=>({score:10500,name:'별빛'})};};
 let res=response();await handler({method:'POST',headers:{'content-type':'application/json'},body:{action:'submit',runId,token,report}},res);assert.equal(res.data.score,10500);assert.equal(calls,1);
 res=response();await handler({method:'GET',headers:{}},res);assert.equal(res.statusCode,405);
 res=response();await handler({method:'POST',headers:{'content-type':'text/plain'},body:{}},res);assert.equal(res.statusCode,415);
 res=response();await handler({method:'POST',headers:{'content-type':'application/json'},body:{action:'submit',runId,token,report:{...report,stage:0}}},res);assert.equal(res.statusCode,400);assert.equal(calls,1);
 globalThis.fetch=async()=>{throw Error('network offline');};res=response();await handler({method:'POST',headers:{'content-type':'application/json'},body:{action:'leaderboard'}},res);assert.equal(res.statusCode,503);assert(!JSON.stringify(res.data).includes('test-key'));
}finally{globalThis.fetch=originalFetch;for(const [key,value] of [['SUPABASE_URL',previousUrl],['SUPABASE_PUBLISHABLE_KEY',previousKey]])if(value===undefined)delete process.env[key];else process.env[key]=value;}
console.log('PASS: name validation, capability tokens, completed-story gating, server score input, save compatibility and API failures.');
