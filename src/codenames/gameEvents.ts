import type {RoomState} from './client';
export const REVEAL_MS=1650;
export const ASSASSIN_SOUND_DELAY_MS=550;
// Published assassin MP3 is about 1.95 s; reserve 2.1 s for it plus a 350 ms pause.
export const ASSASSIN_REVEAL_MS=3000;
export const SHOWDOWN_MS=4400;
export const ACTION_HIT_MS=2350;
export const VICTORY_MS=8500;
export function revealTiming(outcome:NonNullable<RoomState['lastReveal']>['outcome'],reduced:boolean){return outcome==='assassin'?{duration:ASSASSIN_REVEAL_MS,soundDelay:ASSASSIN_SOUND_DELAY_MS}:{duration:reduced?900:REVEAL_MS,soundDelay:reduced?80:550};}
export function victoryScene(winner:'red'|'blue',reason:string|null){return {winner,loser:winner==='red'?'blue' as const:'red' as const,kind:reason==='assassin'?'trap' as const:'duel' as const};}
export function isRoundOpening(previous:RoomState|null,next:RoomState){return !!previous&&next.revision>previous.revision&&next.round===previous.round+1&&next.phase==='clue'&&(previous.phase==='lobby'||previous.phase==='result')}
export function clueIdentity(s:RoomState){
 const h=s.history.at(-1);
 return s.phase==='guess'&&s.clue&&s.turn&&h?.text!=null?JSON.stringify([s.round,s.history.length,s.turn,h.text,h.count]):null;
}
/** Consume only new public events in a newer authoritative projection.
 * A first snapshot, older response, or round reset is not a historical replay. */
export function gameEvents(previous:RoomState|null,next:RoomState){
 const none={reveal:null as RoomState['lastReveal'],clue:false,turn:false,victory:false,mark:false};
 if(!previous||next.round!==previous.round||next.revision<=previous.revision||next.phase==='closed')return none;
 const reveal=next.lastReveal&&next.lastReveal.round===next.round&&next.lastReveal.revision>previous.revision&&next.board.some(c=>c.id===next.lastReveal!.cardId&&c.revealed&&c.color===next.lastReveal!.color)?next.lastReveal:null;
 const key=clueIdentity(next);
 return {reveal,clue:!!key&&key!==clueIdentity(previous),turn:!!next.turn&&next.turn!==previous.turn&&next.phase!=='result',victory:next.phase==='result'&&previous.phase!=='result'&&!!next.winner,mark:!reveal&&next.phase==='guess'&&previous.phase==='guess'&&next.turn===previous.turn&&(next.marks.length!==previous.marks.length||next.marks.some(id=>!previous.marks.includes(id)))};
}
