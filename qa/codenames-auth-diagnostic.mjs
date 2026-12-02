import {randomBytes} from 'node:crypto';
const BASE='https://br-late-math-b9m0r7gn-baleshhaaapi.compute.c-7.eu-central-1.aws.neon.tech/api';
const ORIGIN='https://baleshhaa.figma.site';
const username='cn60diag'+randomBytes(5).toString('hex');
async function probe(label,path,body){
 try{const r=await fetch(BASE+path,{method:body?'POST':'GET',headers:{Origin:ORIGIN,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000),redirect:'error'});const data=await r.json().catch(()=>null);console.log(JSON.stringify({label,status:r.status,error:data?.error?.code??null,health:data?.ok===true,userCreated:!!data?.user,tokenReceived:!!data?.token}));}
 catch(e){console.log(JSON.stringify({label,networkError:e.name}));}
}
await probe('health','/health');
await probe('catalog','/catalog');
await probe('anonymous me','/auth/me');
await probe('invalid registration','/auth/register',{username:'!',displayName:'QA',password:'x'});
await probe('nonexistent login','/auth/login',{username,password:randomBytes(24).toString('hex')});
await probe('valid registration','/auth/register',{username,displayName:'Code Names QA Diagnostic',password:randomBytes(24).toString('hex')});
