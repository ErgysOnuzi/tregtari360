'use strict';
const fs=require('node:fs'),path=require('node:path');
function check(condition,msg){if(!condition)throw Error(msg)}
function main(){
check(process.env.DATABASE_BACKEND==='postgres'&&process.env.DATABASE_URL,'Select PostgreSQL and configure DATABASE_URL');
check(process.env.PG_SSL_MODE!=='disable','TLS verification is required');
const url=new URL(process.env.PUBLIC_URL||'');check(url.protocol==='https:'&&!url.username&&!url.password&&url.pathname==='/'&&!url.search&&!url.hash,'PUBLIC_URL must be an HTTPS origin');
check(process.env.COOKIE_SECURE==='1'&&process.env.REQUIRE_VERIFIED_EMAIL==='1'&&process.env.REQUIRE_ADMIN_2FA==='1'&&process.env.PRODUCTION_LOCKDOWN==='1','Enable secure cookies, email verification, administrator 2FA and production lockdown');
check((process.env.RESEND_API_KEY||(process.env.SMTP_HOST&&process.env.SMTP_PORT&&process.env.SMTP_USER&&process.env.SMTP_PASS))&&process.env.EMAIL_FROM,'Configure Resend or per-site SMTP email credentials');
check(process.env.BANK_TRANSFER_ONLY==='1','Enable direct bank-transfer-only operation');
require('./totp.cjs').key(process.env.ADMIN_2FA_KEY||'');
const tables=new Set();for(const file of fs.readdirSync(path.join(__dirname,'..','supabase')).filter(x=>/^\d+_.*\.sql$/.test(x))){const sql=fs.readFileSync(path.join(__dirname,'..','supabase',file),'utf8');for(const m of sql.matchAll(/CREATE TABLE IF NOT EXISTS ([a-z_]+)/gi))tables.add(m[1]);}
const db=require('./postgres.cjs').open();try{for(const name of tables){const qualified='t360_private.'+name;const v=db.prepare("SELECT to_regclass(?) IS NOT NULL AS present").get(qualified);check(v.present,'Missing migrated table: '+name);for(const privilege of ['SELECT','INSERT','UPDATE','DELETE'])check(db.prepare('SELECT has_table_privilege(current_user,?,?) AS permitted').get(qualified,privilege).permitted,'Missing runtime '+privilege+' grant: '+name);}
const sequences=db.prepare("SELECT schemaname,sequencename FROM pg_sequences WHERE schemaname='t360_private'").all();for(const q of sequences)check(db.prepare("SELECT has_sequence_privilege(current_user,?,'USAGE') AS permitted").get(q.schemaname+'.'+q.sequencename).permitted,'Missing sequence grant: '+q.sequencename);
const tls=db.prepare('SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()').get();check(tls?.ssl,'Database connection is not encrypted');const role=db.prepare('SELECT rolsuper,rolbypassrls FROM pg_roles WHERE rolname=current_user').get();check(role&&!role.rolsuper&&!role.rolbypassrls,'Use a restricted runtime database role, not an administrator');console.log('Preflight passed: configuration, TLS, runtime role and '+tables.size+' migrated tables. Email delivery and public HTTPS still require live tests.');
}finally{db.close()}}
try{main()}catch(e){console.error('Preflight failed: '+(e instanceof TypeError?'Invalid configuration':e.message));process.exitCode=1}
