import type {CNMode} from './client';
// Release gate: do not enable until production schema, function, CORS and account binding are verified.
export const CN_PRODUCTION_ENABLED:boolean=false;
export function cnRoute(search:string):CNMode|null{const q=new URLSearchParams(search);if(q.get('cn')==='1')return 'production';if(q.get('cnqa')==='1')return 'qa';return null}
export function defaultCnMode(enabled:boolean=CN_PRODUCTION_ENABLED):CNMode{return enabled?'production':'qa'}
export function cnTargetUrl(url:URL,mode:CNMode,code?:string){url.searchParams.delete('cn');url.searchParams.delete('cnqa');url.searchParams.delete('cnroom');url.searchParams.set(mode==='production'?'cn':'cnqa','1');if(code&&/^[A-HJ-NP-Z2-9]{6}$/.test(code))url.searchParams.set('cnroom',code);return url}
