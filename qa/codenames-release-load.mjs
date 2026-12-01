// QA only. No production endpoints, no saved credentials, no schema changes.
import {randomBytes,randomUUID} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {setTimeout as sleep} from 'node:timers/promises';
const BASE='https://br-late-math-b9m0r7gn-cnreleaseqa.compute.c-7.eu-central-1.aws.neon.tech/api';
const AUTH='https://br-late-math-b9m0r7gn-baleshhaaapi.compute.c-7.eu-central-1.aws.neon.tech/api';
const ORIGIN='https://baleshhaa.figma.site';
if(process.env.CN_QA_LOAD!=='YES')throw Error('Explicit CN_QA_LOAD=YES required. QA only.');
const levels=[2,5,7],duration=35_000,started=Date.now(),rooms=[],records=[],sync=[],pending=[],issues=[];
let stage='setup',stopping=false,account,consecutive=0,hardStop='',inFlight=0,maxInFlight=0;
const percentile=(values,p)=>{const a=[...values].sort((x,y)=>x-y);return a.length?Math.round(a[Math.max(0,Math.ceil(a.length*p)-1)]):null};
const stats=a=>({n:a.length,min:a.length?Math.round(Math.min(...a)):null,avg:a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):null,p50:percentile(a,.5),p95:percentile(a,.95),max:a.length?Math.round(Math.max(...a)):null});
function halt(reason){if(!hardStop){hardStop=reason;issues.push(reason);console.log('SAFETY STOP:',reason)}}
async function request(path,{method='GET',body,token,host,auth=false,kind='state'}={}){
 const label=stage,t=performance.now();let status=0,data={};inFlight++;maxInFlight=Math.max(maxInFlight,inFlight);
 try{
  const r=await fetch((auth?AUTH:BASE)+path,{method,headers:{Origin:ORIGIN,...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{}),...(host?{'X-Account-Token':host}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(6000),redirect:'error'});
  status=r.status;data=await r.json();
 }catch(e){data={error:{code:e.name==='TimeoutError'?'TIMEOUT':'NETWORK_OR_PARSE'}}}finally{inFlight--}
 const ms=performance.now()-t,ok=status>=200&&status<300;
 const row={stage:label,kind,status,ms:Math.round(ms),code:ok?null:data?.error?.code||'HTTP_ERROR'};records.push(row);
 if(!['setup','ramp','cleanup'].includes(label)){
  if(!ok&&row.code!=='STALE_REVISION'){consecutive++;if(consecutive>=3)halt('Three consecutive unexpected request failures')}else consecutive=0;
  const a=records.filter(x=>x.stage===label);if(a.length>=40&&a.length%20===0){const err=a.filter(x=>x.status<200||x.status>=300);if(err.length/a.length>.05)halt('Stage error rate exceeded 5%');if(percentile(a.slice(-40).map(x=>x.ms),.95)>3000)halt('Recent P95 exceeded 3000 ms')}
 }
 if(status===429)halt('Server rate limit reached; no bypass or retry');
 return {status,data,ok};
}
function requireOK(r,kind){if(!r.ok)throw Error(kind+' '+r.status+' '+(r.data?.error?.code||''));return r.data}
function observe(room,i,state){
 if(!state)return;const old=room.states[i];if(old&&(state.revision<old.revision||state.revision===old.revision&&state.serverNow<old.serverNow))return;
 room.states[i]=state;
 if(state.phase!=='result'&&!['red:leader','blue:leader'].includes(state.you.slot)&&state.board.some(c=>!c.revealed&&'color'in c))halt('Secret card projection exposed to guesser');
 for(const e of pending)if(e.room===room&&e.actor!==i&&!e.seen.has(i)&&state.revision>=e.rev){e.seen.add(i);sync.push({stage:e.stage,kind:e.kind,ms:Math.max(0,Math.round(performance.now()-e.at))})}
}
async function state(room,i){const r=await request('/rooms/'+room.code+'/state',{token:room.tokens[i],host:i===0?account:undefined,kind:'state'});if(r.ok)observe(room,i,r.data.state);return r}
const slots=['red:leader','red:guesser','blue:leader','blue:guesser'];
async function act(room,i,cmd,setup=false){
 const s=room.states[i];if(!s)throw Error('Missing room state');
 const t=performance.now(),label=stage;
 const r=await request('/rooms/'+room.code+'/commands',{method:'POST',token:room.tokens[i],host:i===0?account:undefined,body:{commandId:randomUUID(),expectedRevision:s.revision,command:cmd},kind:cmd.kind});
 if(r.data?.state)observe(room,i,r.data.state);
 if(r.ok&&!setup){const e={room,actor:i,rev:r.data.state.revision,at:t,stage:label,kind:cmd.kind,seen:new Set()};pending.push(e);for(let j=0;j<4;j++)if(j!==i&&room.states[j]?.revision>=e.rev)observe(room,j,room.states[j]);}
 if(setup)requireOK(r,cmd.kind);return r;
}
async function poll(room,i){
 await sleep(i*130+room.index*37);
 while(!stopping&&!hardStop){
  if(!room.commandBusy.has(i)){room.pollBusy.add(i);try{await state(room,i)}finally{room.pollBusy.delete(i)}}
  const phase=room.states[i]?.phase;
  await sleep(['clue','guess'].includes(phase)?1200:3000);
 }
}
async function play(room){
 await sleep(1000+room.index*170);
 while(!stopping&&!hardStop){
  const s=room.states[0];let i=0,cmd=null;
  if(s&&!s.paused){
   const leader=slots.indexOf(s.turn+':leader'),guesser=slots.indexOf(s.turn+':guesser');
   if(s.phase==='clue'&&leader>=0){
    i=leader;let clue='استكشاف';for(const candidate of ['استكشاف','مغامرات','تجريب','تحليل','تأمل','استنتاج'])if(!s.board.some(c=>c.word.includes(candidate)||candidate.includes(c.word))){clue=candidate;break}
    cmd={kind:'give_clue',text:clue,count:'infinity'};
   }else if(s.phase==='guess'&&guesser>=0){
    i=guesser;const marked=s.marks[0],own=s.board.filter(c=>!c.revealed&&c.color===s.turn);
    if(s.clue?.attempts>=2)cmd={kind:'skip'};
    else if(marked!==undefined)cmd={kind:'confirm_guess',cardId:marked};
    else if(own.length)cmd={kind:'toggle_mark',cardId:own[0].id};
   }else if(s.phase==='result'){cmd={kind:'next_round'};}
  }
  if(cmd){room.commandBusy.add(i);try{
   while(room.pollBusy.has(i)&&!stopping&&!hardStop)await sleep(25);
   if(!stopping&&!hardStop)await act(room,i,cmd);
  }catch(e){halt('Gameplay driver: '+e.message)}finally{room.commandBusy.delete(i)}}
  await sleep(4500);
 }
}
async function createRoom(index){
 const tokens=Array.from({length:4},()=>randomBytes(32).toString('hex'));
 const d=requireOK(await request('/rooms',{method:'POST',token:account,body:{timed:false,memberToken:tokens[0]},kind:'create'}),'create');
 const room={code:d.code,tokens,index,states:[d.state],pollBusy:new Set(),commandBusy:new Set(),tasks:[]};rooms.push(room);
 for(let i=1;i<4;i++){const b=requireOK(await request('/rooms/'+room.code+'/join',{method:'POST',body:{name:'Load QA '+index+'-'+i,memberToken:tokens[i]},kind:'join'}),'join');observe(room,i,b.state)}
 for(let i=0;i<4;i++){requireOK(await state(room,i),'setup state');await act(room,i,{kind:'select_slot',slot:slots[i]},true)}
 requireOK(await state(room,0),'start state');await act(room,0,{kind:'start'},true);
 for(let i=0;i<4;i++)room.tasks.push(poll(room,i));room.tasks.push(play(room));
}
function summarize(label){
 const a=records.filter(x=>x.stage===label),bad=a.filter(x=>x.status<200||x.status>=300);
 const byKind={};for(const k of new Set(a.map(x=>x.kind))){const z=a.filter(x=>x.kind===k);byKind[k]={...stats(z.map(x=>x.ms)),errors:z.filter(x=>x.status<200||x.status>=300).length}}
 return {requests:a.length,errors:bad.length,errorPct:a.length?+(100*bad.length/a.length).toFixed(2):null,http:stats(a.map(x=>x.ms)),poll:stats(a.filter(x=>x.kind==='state').map(x=>x.ms)),commands:stats(a.filter(x=>x.kind!=='state').map(x=>x.ms)),sync:stats(sync.filter(x=>x.stage===label).map(x=>x.ms)),expectedSync:pending.filter(x=>x.stage===label).length*3,byKind,statuses:Object.fromEntries([...new Set(a.map(x=>x.status))].map(n=>[n,a.filter(x=>x.status===n).length])),errorCodes:Object.fromEntries([...new Set(bad.map(x=>x.code))].map(n=>[n,bad.filter(x=>x.code===n).length]))};
}
const completed=[];
try{
 const health=requireOK(await request('/health',{kind:'health'}),'health');if(health.releaseEnabled!==true)throw Error('QA preflight is not enabled');
 const a=requireOK(await request('/auth/register',{auth:true,method:'POST',body:{displayName:'Bundle 60 Load QA',username:'cn60load'+randomBytes(6).toString('hex'),password:randomBytes(24).toString('hex')},kind:'register'}),'register');account=a.token;
 for(const level of levels){
  stage='ramp';while(rooms.length<level&&!hardStop)await createRoom(rooms.length+1);
  if(hardStop)break;stage=String(level*4)+' players';console.log('Stage:',stage,'rooms:',level);
  const end=performance.now()+duration;
  while(performance.now()<end&&!hardStop)await sleep(500);
  if(!hardStop)completed.push(stage);
  console.log(JSON.stringify({stage,...summarize(stage)}));
  if(hardStop)break;
 }
}catch(e){halt(e.message)}
finally{
 stopping=true;await Promise.allSettled(rooms.flatMap(r=>r.tasks));stage='cleanup';let closed=0;
 for(const room of rooms){try{requireOK(await state(room,0),'cleanup state');if(room.states[0].phase!=='closed')await act(room,0,{kind:'end_game'},true);closed++}catch(e){issues.push('Room cleanup failed: '+e.message)}}
 const result={environment:'Neon QA preflight; restricted runtime and account-bound host sessions',durationSeconds:Math.round((Date.now()-started)/1000),roomsCreated:rooms.length,roomsClosed:closed,temporaryAccountCreated:!!account,completed,hardStop:hardStop||null,issues,maxInFlight,totalRequests:records.length,stages:Object.fromEntries(levels.map(x=>[x*4+' players',summarize(x*4+' players')])),setup:summarize('setup'),ramp:summarize('ramp'),cleanup:summarize('cleanup'),syncDefinition:'Elapsed from command request start until another player receives revision >= accepted revision. Not animation or browser timing.',stageSeconds:duration/1000};
 writeFileSync('bundle60-load-results.json',JSON.stringify(result,null,2));console.log('FINAL',JSON.stringify(result));
 if(hardStop||closed!==rooms.length||completed.length!==levels.length)process.exitCode=1;
}
