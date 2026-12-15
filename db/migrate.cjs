'use strict';
const fs=require('node:fs'),path=require('node:path'),postgres=require('postgres');
async function main(){
 const raw=process.env.MIGRATION_DATABASE_URL||process.env.DATABASE_URL;if(!raw)throw Error('MIGRATION_DATABASE_URL is required');
 const url=new URL(raw);for(const k of ['sslmode','sslrootcert','sslcert','sslkey'])url.searchParams.delete(k);
 const local=['localhost','127.0.0.1','postgres'].includes(url.hostname);
 const ssl=process.env.PG_SSL_MODE==='disable'&&local?false:{rejectUnauthorized:true,...(process.env.PG_SSL_CA_FILE?{ca:fs.readFileSync(process.env.PG_SSL_CA_FILE,'utf8')}:{})};
 const sql=postgres(url.toString(),{max:1,prepare:false,ssl,connect_timeout:10});
 try{
  const dir=path.join(__dirname,'..','supabase');
  for(const name of fs.readdirSync(dir).filter(x=>/^\d+_.*\.sql$/.test(x)).sort()){
   await sql.unsafe(fs.readFileSync(path.join(dir,name),'utf8')).simple();console.log('Applied '+name);
  }
 }finally{await sql.end({timeout:5})}
}
main().catch(e=>{console.error('Migration failed: '+(e.code||e.message));process.exitCode=1});
