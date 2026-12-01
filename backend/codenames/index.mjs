import pg from 'pg';
import {attachDatabasePool} from '@neon/functions';
import {createPgStore} from './db.mjs';
import {createHandler} from './service.mjs';
let handler;
export default {async fetch(request){try{if(!handler){
 const {DATABASE_URL,CN_DATABASE_URL,CN_ALLOWED_ORIGINS,CN_IP_PEPPER,CN_ACCOUNT_BOUND_MEMBERS,CN_PRODUCTION,CN_RELEASE_ENABLED}=process.env;
 const production=CN_PRODUCTION==='1',connectionString=production?CN_DATABASE_URL:DATABASE_URL;
 if(!connectionString||!CN_ALLOWED_ORIGINS||!CN_IP_PEPPER||CN_IP_PEPPER.length<24||production&&CN_ACCOUNT_BOUND_MEMBERS!=='1')throw new Error('Configuration incomplete');
 const pool=new pg.Pool({connectionString,max:5,idleTimeoutMillis:30000,connectionTimeoutMillis:7000});
 attachDatabasePool(pool);
 const readiness=production?async()=>{const r=await pool.query("SELECT count(*)>=25 AS ready FROM codenames.words WHERE enabled");return r.rows[0]?.ready===true}:async()=>true;
 handler=createHandler(createPgStore(pool,{restrictedAuth:production}),{corsOrigins:CN_ALLOWED_ORIGINS,ipPepper:CN_IP_PEPPER,requireAccountForMembers:CN_ACCOUNT_BOUND_MEMBERS==='1',productionJoinLimits:production,releaseEnabled:!production||CN_RELEASE_ENABLED==='1',readiness});
 }return await handler.fetch(request);}catch{return new Response(JSON.stringify({error:{code:'SERVICE_UNAVAILABLE'}}),{status:503,headers:{'content-type':'application/json','cache-control':'no-store'}});}}};
