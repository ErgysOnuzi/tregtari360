'use strict';
const {parentPort,workerData}=require('node:worker_threads'),fs=require('node:fs');
const postgres=require('postgres');
const {port}=workerData;
const numeric=x=>{const n=Number(x);if(!Number.isSafeInteger(n))throw Error('Unsafe bigint value');return n};
const url=new URL(process.env.DATABASE_URL);
for(const k of ['sslmode','sslrootcert','sslcert','sslkey'])url.searchParams.delete(k);
const local=['localhost','127.0.0.1','postgres'].includes(url.hostname);
const ssl=process.env.PG_SSL_MODE==='disable'&&local?false:{rejectUnauthorized:true,...(process.env.PG_SSL_CA_FILE?{ca:fs.readFileSync(process.env.PG_SSL_CA_FILE,'utf8')}:{})};
const sql=postgres(url.toString(),{max:1,prepare:false,ssl,connect_timeout:10,idle_timeout:0,max_lifetime:null,types:{bigint:{to:20,from:[20],serialize:String,parse:numeric}},connection:{search_path:'t360_private,pg_catalog',statement_timeout:15000,lock_timeout:10000}});
let conn,transaction=false,broken=false;
const identity=new Set(['users','listings','orders','bids','threads','messages','reports','audit','negotiations']);
function translate(text,mode){let n=0;let q=text.replace(/\?/g,()=>'$'+(++n));if(/^INSERT OR IGNORE INTO /i.test(q))q=q.replace(/^INSERT OR IGNORE INTO /i,'INSERT INTO ')+' ON CONFLICT DO NOTHING';const m=q.match(/^INSERT INTO ([a-z_]+)\s*\(/i);if(mode==='run'&&m&&identity.has(m[1]))q+=' RETURNING id';return q}
async function handle({mode,text,args}){if(broken)throw Error('Database connection lost; restart required');if(!conn){conn=await sql.reserve();await conn.unsafe('SELECT 1 FROM t360_private.users LIMIT 1')}
if(mode==='close'){if(transaction)await conn.unsafe('ROLLBACK');conn.release();await sql.end({timeout:2});return null}
try{const q=translate(text,mode);const rows=await conn.unsafe(q,args||[]);if(mode==='exec'){if(text==='BEGIN')transaction=true;if(text==='COMMIT'||text==='ROLLBACK')transaction=false;return null}
if(mode==='get')return rows[0]??null;if(mode==='all')return [...rows];return {changes:rows.count,lastInsertRowid:rows[0]?.id??0};
}catch(e){if(!e.code||/^08/.test(e.code)||['57P01','57P02','57P03','CONNECTION_CLOSED','CONNECTION_DESTROYED','CONNECT_TIMEOUT','ECONNRESET','EPIPE'].includes(e.code)){broken=true}throw e}}
port.on('message',async msg=>{let result;try{result={ok:true,value:await handle(msg)}}catch(e){result={ok:false,error:String(e.code||'DATABASE_ERROR'),broken}}port.postMessage(result);Atomics.store(msg.flag,0,1);Atomics.notify(msg.flag,0);if(msg.mode==='close')port.close()});
