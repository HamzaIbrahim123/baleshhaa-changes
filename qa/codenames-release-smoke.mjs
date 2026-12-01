// Production is probed only while closed. All gameplay/account creation is on QA.
import {randomBytes,randomUUID} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const PROD='https://br-autumn-pond-b92zfumu-baleshhaacodenames.compute.c-7.eu-central-1.aws.neon.tech/api';
const QA='https://br-late-math-b9m0r7gn-cnreleaseqa.compute.c-7.eu-central-1.aws.neon.tech/api';
const AUTH='https://br-late-math-b9m0r7gn-baleshhaaapi.compute.c-7.eu-central-1.aws.neon.tech/api';
const ORIGIN='https://baleshhaa.figma.site';
if(process.env.CN_QA_PREFLIGHT!=='YES')throw Error('Explicit CN_QA_PREFLIGHT=YES required');
const results=[];let room='',host='',second='',credentials,closed=false;
const tokens=Array.from({length:4},()=>randomBytes(32).toString('hex'));
async function call(base,path,{method='GET',body,bearer,account,origin=ORIGIN}={}){
 const t=performance.now();
 const r=await fetch(base+path,{method,headers:{Origin:origin,...(body?{'Content-Type':'application/json'}:{}),...(bearer?{Authorization:'Bearer '+bearer}:{}),...(account?{'X-Account-Token':account}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000),redirect:'error'});
 const data=await r.json().catch(()=>null);
 return {status:r.status,body:data,origin:r.headers.get('access-control-allow-origin'),ms:Math.round(performance.now()-t)};
}
function check(label,ok){results.push({label,passed:!!ok});console.log(label,ok?'PASS':'FAIL');if(!ok)throw Error(label);}
const qa=(path,opts)=>call(QA,path,opts);
const state=(i,account=i===0?host:i===1?second:undefined)=>qa('/rooms/'+room+'/state',{bearer:tokens[i],account});
const command=(i,revision,cmd,account=i===0?host:i===1?second:undefined,id=randomUUID())=>qa('/rooms/'+room+'/commands',{method:'POST',bearer:tokens[i],account,body:{expectedRevision:revision,commandId:id,command:cmd}});
async function register(prefix){const cred={displayName:'CN60 QA '+prefix,username:prefix+randomBytes(5).toString('hex'),password:randomBytes(24).toString('hex')};const r=await call(AUTH,'/auth/register',{method:'POST',body:cred});console.log('QA registration status',r.status,'code',r.body?.error?.code??'none');check('QA register '+prefix,[200,201].includes(r.status)&&!!r.body?.token);return {cred,token:r.body.token}}
try{
 let r=await call(PROD,'/health');check('production health uses restricted DB, public release off',r.status===200&&r.body?.releaseEnabled===false&&r.origin===ORIGIN);
 r=await call(PROD,'/rooms',{method:'POST',body:{timed:false,memberToken:tokens[0]}});check('production create denied while release is off',r.status===503&&r.body?.error?.code==='RELEASE_DISABLED');
 r=await call(PROD,'/rooms/ABC234/state',{bearer:tokens[0]});check('production state denied while release is off',r.status===503&&r.body?.error?.code==='RELEASE_DISABLED');
 r=await call(PROD,'/health',{origin:'https://invalid.example'});check('production rejects wrong origin',r.status===403&&r.origin===null);
 r=await qa('/health');check('QA preflight healthy and enabled',r.status===200&&r.body?.releaseEnabled===true);
 const a=await register('cn60host');host=a.token;credentials=a.cred;second=(await register('cn60guest')).token;
 r=await qa('/rooms',{method:'POST',body:{timed:false,memberToken:tokens[0]}});check('unauthenticated creation rejected',r.status===401);
 r=await qa('/rooms',{method:'POST',bearer:host,body:{timed:false,memberToken:tokens[0]}});check('QA valid account creates room',r.status===201&&!!r.body?.code);room=r.body.code;
 r=await state(0,null);check('host member token alone denied',r.status===401);
 r=await state(0,second);check('different account denied',r.status===401);
 r=await state(0);check('matching host account accepted',r.status===200);
 for(let i=1;i<4;i++){r=await qa('/rooms/'+room+'/join',{method:'POST',account:i===1?second:undefined,body:{name:'QA '+i,memberToken:tokens[i]}});check('join seat '+i,r.status===201)}
 check('registered guest session required',(await state(1,null)).status===401);
 check('anonymous guest can read state',(await state(2)).status===200);
 const slots=['red:leader','red:guesser','blue:leader','blue:guesser'];
 for(let i=0;i<4;i++){r=await state(i);check('select slot '+i,(await command(i,r.body.state.revision,{kind:'select_slot',slot:slots[i]})).status===200)}
 r=await state(0);check('non-host cannot start',(await command(1,r.body.state.revision,{kind:'start'})).status===403);
 check('host can start',(await command(0,r.body.state.revision,{kind:'start'})).status===200);
 for(let i=0;i<4;i++){r=await state(i);check('role projection '+i,r.status===200&&r.body.state.board.length===25&&r.body.state.board.filter(x=>'color'in x).length===(i%2===0?25:0))}
 r=await call(AUTH,'/auth/logout',{method:'POST',bearer:host});check('logout revokes host session',r.status===200);
 check('revoked host state denied',(await state(0)).status===401);
 const guestState=(await state(2)).body.state;check('revoked host command denied',(await command(0,guestState.revision,{kind:'skip'})).status===401);
 r=await call(AUTH,'/auth/login',{method:'POST',body:{username:credentials.username,password:credentials.password}});check('same QA account reauthenticates',r.status===200&&!!r.body?.token);host=r.body.token;
 r=await state(0);check('host seat restored after new session',r.status===200&&r.body.state.you.isHost);
 const current=r.body.state,leader=current.turn==='red'?0:2,guesser=leader+1;
 r=await state(leader);const wordList=r.body.state.board.map(c=>c.word);const clue=['تجريبي','استكشاف','مغامرات','تحليل','استنتاج'].find(c=>!wordList.some(w=>w.includes(c)||c.includes(w)));
 r=await command(leader,r.body.state.revision,{kind:'give_clue',text:clue,count:'infinity'});check('clue after reauthentication',r.status===200);
 const own=(await state(leader)).body.state.board.find(c=>!c.revealed&&c.color===current.turn);r=await state(guesser);const revision=r.body.state.revision,id=randomUUID(),cmd={kind:'toggle_mark',cardId:own.id};
 check('mark card',(await command(guesser,revision,cmd,undefined,id)).status===200);
 r=await command(guesser,revision,cmd,undefined,id);check('idempotent replay accepted once',r.status===200&&r.body.duplicate===true);
 r=await state(guesser);r=await command(guesser,r.body.state.revision,{kind:'confirm_guess',cardId:own.id});check('guess accepted',r.status===200);
}finally{
 if(room&&host){try{const s=await state(0);const r=await command(0,s.body.state.revision,{kind:'end_game'});closed=r.status===200&&r.body.state.phase==='closed';}catch{}results.push({label:'QA room closed',passed:closed});console.log('QA room closed',closed?'PASS':'FAIL')}
 const report={checks:results,passed:results.filter(x=>x.passed).length,failed:results.filter(x=>!x.passed).length,closed,productionWrites:false};
 writeFileSync('bundle60-live-results.json',JSON.stringify(report,null,2));console.log('FINAL_SMOKE',JSON.stringify(report));
 if(report.failed)process.exitCode=1;
}
