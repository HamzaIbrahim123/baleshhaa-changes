import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import CodeNamesLobby from '../src/codenames/CodeNamesLobby';
import CodeNamesBoard from '../src/codenames/CodeNamesBoard';
import CodeNamesRules from '../src/codenames/CodeNamesRules';
import AudioSettings from '../src/codenames/AudioSettings';
import {VictoryLayer,MissionLayer} from '../src/codenames/GameMotion';
import type {RoomState,Command} from '../src/codenames/client';
import type {GameSound} from '../src/codenames/gameSound';
import '../src/index.css';
const words=['شمس','قمر','كرة القدم','طائرة ورقية','مملكة عربية','عبد الرحمن','الجمهورية العربية','المحيط الأطلسي','غزال','جبل','حديقة الحيوانات','مفتاح','نهر النيل','مكتبة عامة','تكنولوجيا المعلومات','دولاب','مستشفى','صحراء','مطار دولي','أسد','قطار سريع','هاتف','شجرة نخيل','بحر','اللغة العربية'];
const params=new URLSearchParams(location.search),mode=params.get('mode')||'guess';
const role=mode==='clue'?'red:leader':'red:guesser';
const players=['red:leader','red:guesser','blue:leader','blue:guesser'].map((slot,i)=>({id:'p'+i,name:i===0?'عبد الرحمن عبد الله':'لاعب '+(i+1),slot:slot as RoomState['you']['slot'],connected:true,isHost:i===0}));
const base:RoomState={board:words.map((word,id)=>({id,word,revealed:id===4,...(id===4?{color:'red' as const}:mode==='clue'?{color:id===24?'assassin':id%3===0?'red':id%3===1?'blue':'neutral'}:{})})),marks:mode==='guess'?[2]:[],clue:mode==='guess'?{text:'مغامرة',count:3,attempts:1}:null,history:mode==='guess'?[{team:'red',leader:players[0].name,guesser:players[1].name,text:'مغامرة',count:3,guesses:[],endReason:null}]:[],winner:mode==='result'?'red':null,reason:mode==='result'?'all_words':null,deadline:mode==='result'?null:Date.now()+120000,serverNow:Date.now(),pausedRemaining:null,starter:'red',canCut:false,lastReveal:null,revision:10,phase:mode==='clue'?'clue':mode==='result'?'result':'guess',timed:true,round:1,players,you:{id:mode==='guess'?'p1':'p0',slot:role,isHost:mode!=='guess'},paused:false,turn:'red',remaining:{red:8,blue:8},score:{red:1,blue:0}};
const noop=()=>{},sound:GameSound={muted:false,music:40,effects:85,ready:true,play:noop,stop:noop,toggle:noop,setMusic:noop,setEffects:noop,preview:noop};
function Fixture(){
 const [s,setS]=useState(base),[modal,setModal]=useState<'rules'|'audio'|null>(null);
 const command=async(c:Command)=>{if(c.kind==='toggle_mark')setS(old=>({...old,marks:old.marks.includes(c.cardId)?old.marks.filter(n=>n!==c.cardId):[...old.marks,c.cardId]}));if(c.kind==='confirm_guess')setS(old=>({...old,marks:old.marks.filter(n=>n!==c.cardId),board:old.board.map(x=>x.id===c.cardId?{...x,revealed:true,color:'red'}:x)}));};
 if(mode==='entry'||mode==='lobby')return <CodeNamesLobby onBack={noop}/>;
 return <div className="cn-shell" dir="rtl" data-cn-playing="true"><div className="cn-content"><header className="cn-header"><button className="cn-brand">بلّشها*</button><span className="cn-serial">CODE NAMES / 01</span><button className="cn-sound-toggle" aria-label="إعدادات الصوت" onClick={()=>setModal('audio')}>♫</button><button className="cn-sound-toggle">♪</button><button className="btn btn-gold">الألعاب</button></header><div className="cn-qa-banner">نسخة تجريبية — QA فقط</div><CodeNamesBoard state={s} busy={false} onCommand={command} onEnd={noop} onRules={()=>setModal('rules')} onHome={noop} sound={sound} introRound={null} onIntroConsumed={noop}/></div>{modal==='rules'&&<CodeNamesRules onClose={()=>setModal(null)}/ >}{modal==='audio'&&<AudioSettings sound={sound} onClose={()=>setModal(null)}/ >}{mode==='victory'&&<VictoryLayer win={{key:'fixture',team:'red',own:true,reason:'all_words',duration:8500}}/>}{mode==='mission'&&<MissionLayer round={1} team="red" onDismiss={noop}/>}</div>
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
