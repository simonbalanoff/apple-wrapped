import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createImportService} from './import-service.js';
const id='a'.repeat(32), owner={url:'http://localhost:3000/',tab:{id:1}};
const fast={year:2026,api:{requests:[{name:'year-summary',status:200,body:{data:[{type:'music-summaries',attributes:{year:2026,listenTimeInMinutes:64214,token:'secret-user-token'},views:{}}]}}]}};
function setup(){
 const state={},calls=[],messages=[];const tabs=new Map([[1,{id:1,url:owner.url,windowId:1}],[2,{id:2,url:'https://music.apple.com/us/replay'}]]);
 const api={storage:{session:{async get(key){return {[key]:structuredClone(state[key])};},async set(value){Object.assign(state,structuredClone(value));},async remove(key){delete state[key];}}},
 tabs:{async create(options){calls.push(['create',options]);return tabs.get(2);},async get(tabId){return tabs.get(tabId);},async update(tabId,options){calls.push(['activate',tabId]);return tabs.get(tabId);},async remove(tabId){calls.push(['remove',tabId]);},async sendMessage(tabId,message){messages.push({tabId,message});}},
 windows:{async update(){}},cookies:{async get(options){calls.push(['cookie',options]);return {value:'secret-user-token'};}},scripting:{async executeScript(options){calls.push(['script',options.args]);return [{result:structuredClone(fast)}];}}};
 return {api,state,calls,messages,tabs,service:createImportService(api)};
}
test('imports automatically, sends only normalized stats, and closes its own tab after acknowledgment',async()=>{
 const f=setup();await f.service.handle({type:'APPLE_WRAPPED_START_IMPORT',requestId:id,year:2026},owner);
 const response=await f.service.handle({type:'APPLE_WRAPPED_REPLAY_READY'},{url:'https://music.apple.com/us/replay',tab:{id:2}});
 assert.equal(response.status,'ready');assert.ok(f.calls.some(call=>call[0]==='activate'&&call[1]===1));
 const delivered=f.messages.find(item=>item.message.status==='ready');assert.equal(delivered.message.data.totals.minutes,64214);assert.doesNotMatch(JSON.stringify(delivered),/secret-user-token|token/);
 assert.ok(!f.calls.some(call=>call[0]==='remove'));
 await f.service.handle({type:'APPLE_WRAPPED_ACK_IMPORT',requestId:id},owner);assert.ok(f.calls.some(call=>call[0]==='remove'&&call[1]===2));assert.ok(!f.calls.some(call=>call[0]==='remove'&&call[1]===1));assert.deepEqual(f.state,{});
});
test('rejects cross-origin requests and acknowledgments from other tabs',async()=>{
 const f=setup();await assert.rejects(f.service.handle({type:'APPLE_WRAPPED_START_IMPORT',requestId:id,year:2026},{url:'https://evil.test',tab:{id:1}}),/approved/);
 await f.service.handle({type:'APPLE_WRAPPED_START_IMPORT',requestId:id,year:2026},owner);
 await assert.rejects(f.service.handle({type:'APPLE_WRAPPED_CANCEL_IMPORT',requestId:id},{...owner,tab:{id:3}}),/belong/);
 const response=await f.service.handle({type:'APPLE_WRAPPED_REPLAY_READY'},{url:'https://music.apple.com/us/replay',tab:{id:3}});assert.equal(response.status,'idle');assert.ok(!f.calls.some(call=>call[0]==='cookie'));
});
test('retains completed data for page reload recovery and validates nonce',async()=>{
 const f=setup();await f.service.handle({type:'APPLE_WRAPPED_START_IMPORT',requestId:id,year:2026},owner);await f.service.handle({type:'APPLE_WRAPPED_REPLAY_READY'},{url:'https://music.apple.com/us/replay',tab:{id:2}});
 const again=createImportService(f.api);await again.handle({type:'APPLE_WRAPPED_RESUME_IMPORT',requestId:id},owner);assert.equal(f.messages.filter(item=>item.message.status==='ready').length,2);
 await assert.rejects(again.handle({type:'APPLE_WRAPPED_ACK_IMPORT',requestId:'b'.repeat(32)},owner),/belong/);
});
test('cancelling during collection prevents later delivery',async()=>{
 const f=setup();let finish;f.api.scripting.executeScript=()=>new Promise(resolve=>finish=resolve);
 await f.service.handle({type:'APPLE_WRAPPED_START_IMPORT',requestId:id,year:2026},owner);
 const task=f.service.handle({type:'APPLE_WRAPPED_REPLAY_READY'},{url:'https://music.apple.com/us/replay',tab:{id:2}});
 while(!finish)await new Promise(resolve=>setImmediate(resolve));
 await f.service.handle({type:'APPLE_WRAPPED_CANCEL_IMPORT',requestId:id},owner);finish([{result:fast}]);assert.equal((await task).status,'cancelled');assert.ok(!f.messages.some(item=>item.message.status==='ready'));
});
test('never delivers listening data if the source tab navigated to another origin',async()=>{
 const f=setup();await f.service.handle({type:'APPLE_WRAPPED_START_IMPORT',requestId:id,year:2026},owner);f.tabs.get(1).url='https://evil.test';await f.service.handle({type:'APPLE_WRAPPED_REPLAY_READY'},{url:'https://music.apple.com/us/replay',tab:{id:2}});assert.ok(!f.messages.some(item=>item.message.status==='ready'));
});
test('closing the source clears pending data and closing Apple gives a recoverable error',async()=>{
 const f=setup();await f.service.handle({type:'APPLE_WRAPPED_START_IMPORT',requestId:id,year:2026},owner);
 await f.service.handleTabClosed(2);assert.ok(f.messages.some(item=>item.message.status==='error'));assert.match(f.messages.at(-1).message.error,/tab was closed/);
 await f.service.handleTabClosed(1);assert.deepEqual(f.state,{});assert.ok(f.calls.some(call=>call[0]==='remove'&&call[1]===2));
});
