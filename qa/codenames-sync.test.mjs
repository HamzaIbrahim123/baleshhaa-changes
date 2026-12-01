import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const importCompiled=async path=>import('data:text/javascript;base64,'+Buffer.from(readFileSync(path,'utf8')).toString('base64'));
const {acceptsRoom,pollDelay,transientError,retrySameCommand,createRoomPoller}=await importCompiled(process.env.CN_SYNC_JS);
const {stampRoom,remainingAt,cnApi,CNError}=await importCompiled(process.env.CN_CLIENT_JS);
const room=(revision,serverNow,code='ABC234')=>({code,state:{revision,serverNow}});
test('late snapshots do not overwrite newer revision or server clock',()=>{
 const a=room(4,2000);assert(!acceptsRoom(a,room(3,3000)));assert(!acceptsRoom(a,room(4,1999)));assert(acceptsRoom(a,room(4,2001)));assert(acceptsRoom(a,room(5,1999)));assert(acceptsRoom(null,a));
});
test('adaptive polling: active, lobby, hidden, paused and exponential recovery',()=>{
 assert.equal(pollDelay('guess',false,false,0),1200);assert.equal(pollDelay('clue',false,false,0),1200);assert.equal(pollDelay('lobby',false,false,0),3000);assert.equal(pollDelay('result',false,false,0),3000);assert.equal(pollDelay('guess',true,false,0),5000);assert.equal(pollDelay('clue',false,true,0),2000);
 assert.deepEqual([1,2,3,8].map(n=>pollDelay('guess',false,false,n)),[2000,4000,8000,8000]);
});
test('server clock uses monotonic time, bounded latency and authoritative pause',()=>{
 const r={code:'ABC234',state:{serverNow:5000,deadline:15000,paused:false,pausedRemaining:null}};
 stampRoom(r,100,500);assert.equal(remainingAt(r.state,500,500),9800);assert.equal(remainingAt(r.state,800,500),9500);assert.equal(remainingAt(r.state,20000,500),0);
 const s={...r.state,paused:true,pausedRemaining:6400};assert.equal(remainingAt(s,100000,0),6400);
 const n={...r,state:{...r.state}};stampRoom(n,0,10000);assert.equal(remainingAt(n.state,10000,0),9250);
 assert.equal(remainingAt({...r.state,deadline:null},500,0),null);
});
test('transient retry uses one command ID and never retries conflict or validation error',async()=>{
 const ids=[];let wait=0;const result=await retrySameCommand(async id=>{ids.push(id);if(ids.length===1)throw new CNError('TIMEOUT',0);return 7},'same-id',()=>true,async()=>{wait++});
 assert.equal(result,7);assert.deepEqual(ids,['same-id','same-id']);assert.equal(wait,1);
 for(const e of [new CNError('STALE_REVISION',409),new CNError('LOGIN_REQUIRED',401),new CNError('RATE_LIMITED',429)]){let tries=0;await assert.rejects(retrySameCommand(async()=>{tries++;throw e},'x',()=>true,async()=>{}),x=>x===e);assert.equal(tries,1)}
 assert(transientError(new CNError('SERVICE_UNAVAILABLE',503)));
});
test('retry does not transmit after losing online or room scope',async()=>{
 let allowed=true,n=0;await assert.rejects(retrySameCommand(async()=>{n++;throw new CNError('NETWORK',0)},'id',()=>allowed,async()=>{allowed=false}),e=>e.code==='NETWORK');assert.equal(n,1);
});
test('transport retry preserves exact serialized body after a lost response',async()=>{
 const oldFetch=globalThis.fetch,oldWindow=globalThis.window;globalThis.window={setTimeout,clearTimeout};const calls=[];
 globalThis.fetch=async(_url,opts)=>{calls.push(opts.body);if(calls.length===1)throw Error('lost reply');return new Response(JSON.stringify({code:'ABC234',state:{revision:8,serverNow:1000},duplicate:true}),{status:200})};
 try{const id='c215d4e8-b35d-4f47-a3e4-64e8b6ae9237';const r=await retrySameCommand(x=>cnApi.command('ABC234','a'.repeat(64),7,{kind:'toggle_mark',cardId:4},undefined,x),id,()=>true,async()=>{});assert.equal(r.duplicate,true);assert.equal(calls.length,2);assert.equal(calls[0],calls[1]);assert.equal(JSON.parse(calls[0]).expectedRevision,7);assert.equal(JSON.parse(calls[0]).commandId,id)}finally{globalThis.fetch=oldFetch;globalThis.window=oldWindow}
});
function fakePoll(){let next=0,blocked=false,requests=[],max=0,active=0;const timers=new Map();const loop=createRoomPoller({blocked:()=>blocked,delay:()=>1200,setTimer:(cb,ms)=>{const id=++next;timers.set(id,{cb,ms});return id},clearTimer:id=>timers.delete(id),request:signal=>{active++;max=Math.max(max,active);return new Promise(resolve=>requests.push({signal,finish:()=>{active--;resolve()}}))}});const tick=()=>{const [id,t]=timers.entries().next().value;timers.delete(id);t.cb()};const flush=async()=>{await Promise.resolve();await Promise.resolve()};return {loop,timers,requests,tick,flush,setBlocked:v=>blocked=v,max:()=>max}}
test('poller coalesces wake events, serializes requests, queues one immediate refresh',async()=>{
 const x=fakePoll();x.loop.wake();x.loop.wake();assert.equal(x.timers.size,1);x.tick();assert.equal(x.requests.length,1);x.loop.wake();x.loop.wake();assert.equal(x.timers.size,0);x.requests[0].finish();await x.flush();assert.equal([...x.timers.values()][0].ms,0);x.tick();assert.equal(x.requests.length,2);assert.equal(x.max(),1);x.requests[1].finish();await x.flush();assert.equal([...x.timers.values()][0].ms,1200);x.loop.stop();assert.equal(x.timers.size,0);
});
test('poller blocks during commands or offline, aborts in-flight, and never schedules after stop',async()=>{
 const x=fakePoll();x.setBlocked(true);x.loop.wake();x.tick();assert.equal(x.requests.length,0);assert.equal([...x.timers.values()][0].ms,1000);x.setBlocked(false);x.loop.wake();x.tick();assert.equal(x.requests.length,1);x.loop.cancelRequest();assert(x.requests[0].signal.aborted);x.loop.stop();x.requests[0].finish();await x.flush();assert.equal(x.timers.size,0);x.loop.wake();assert.equal(x.timers.size,0);
});
