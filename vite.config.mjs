import {defineConfig} from 'vite';import tailwindcss from '@tailwindcss/vite';
// Only unrelated game modules are stubbed for this isolated App/CN integration test.
const stubs={
 './data':"export const GAMES=[{id:'seen-jeem',title:'سين جيم',image:'',status:'available'},{id:'codenames',title:'كود نيمز',image:'',status:'available'}];export const HELPS=[];",
 './AdminStudio':"export default function Stub(){return null}",
 './LiveMatch':"export default function Stub(){return null}",
 './letters/RoomLobby':"export function LettersRoomLobby(){return null}",
 './letters/roomClient':"export function roomsBackendConfigured(){return true}",
 './letters/LettersEntry':"export function LettersEntry(){return null}",
 './letters/LettersDemo':"export function LettersDemo(){return null}",
 './letters/LettersPresenterDemo':"export function LettersPresenterDemo(){return null}",
 './letters/LettersLocalViewer':"export function LettersLocalViewer(){return null}",
 './liveApi':"export const gameApi={progress:async()=>({categories:[]})};",
 './categoryCover':"export function categoryCoverSrc(){return ''}"
};
export default defineConfig({plugins:[{name:'qa59-isolation',enforce:'pre',resolveId(id,importer){if(importer?.endsWith('/src/App.tsx')&&Object.hasOwn(stubs,id))return '\0qa59:'+id},load(id){if(id.startsWith('\0qa59:'))return stubs[id.slice(6)]},transform(code,id){if(id.endsWith('/src/codenames/productionConfig.ts')&&process.env.CN_TEST_ENABLE_PRODUCTION==='YES')return code.replace('CN_PRODUCTION_ENABLED:boolean=false','CN_PRODUCTION_ENABLED:boolean=true')}},tailwindcss()],esbuild:{jsx:'automatic'}});