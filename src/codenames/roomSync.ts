import type {Room,RoomState} from './client';
export function acceptsRoom(current:Room|null,next:Room){
 return !current||current.code!==next.code||next.state.revision>current.state.revision||
 (next.state.revision===current.state.revision&&next.state.serverNow>=current.state.serverNow);
}
export function pollDelay(phase:RoomState['phase'],hidden:boolean,paused:boolean,failures:number){
 if(failures>0)return Math.min(8000,1000*2**Math.min(failures,3));
 if(hidden)return 5000;
 if(paused)return 2000;
 return phase==='clue'||phase==='guess'?1200:3000;
}
export function transientError(e:unknown){
 const x=e as {status?:number;code?:string}|null;
 return !!x&&(x.code==='NETWORK'||x.code==='TIMEOUT'||(typeof x.status==='number'&&x.status>=500&&x.status<=599));
}
/** A retry always uses the exact original id and revision. Never retry a conflict. */
export async function retrySameCommand<T>(send:(id:string)=>Promise<T>,id:string,canRetry:()=>boolean,wait:()=>Promise<void>){
 try{return await send(id)}catch(e){if(!transientError(e)||!canRetry())throw e;await wait();if(!canRetry())throw e;return send(id)}
}
/** Single flight, adaptive timeout, queued wake. Stop cancels scheduled ticks and active request. */
export function createRoomPoller(options:{request:(signal:AbortSignal)=>Promise<void>;delay:()=>number;blocked:()=>boolean;setTimer:(cb:()=>void,ms:number)=>number;clearTimer:(id:number)=>void}){
 let stopped=false,running=false,pending=false,timer:number|null=null,controller:AbortController|null=null;
 const schedule=(ms:number)=>{if(stopped)return;if(timer!==null)options.clearTimer(timer);timer=options.setTimer(()=>{timer=null;void tick()},ms)};
 async function tick(){if(stopped)return;if(running){pending=true;return}if(options.blocked()){schedule(1000);return}
  running=true;controller=new AbortController();
  try{await options.request(controller.signal)}catch{/* request owns error reporting */}finally{running=false;controller=null;if(!stopped){const next=pending?0:options.delay();pending=false;schedule(next)}}
 }
 return {wake(){if(stopped)return;if(running){pending=true;return}schedule(0)},cancelRequest(){controller?.abort()},stop(){stopped=true;if(timer!==null)options.clearTimer(timer);timer=null;controller?.abort()}};
}
