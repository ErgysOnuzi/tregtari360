'use strict';
// Bounded smoke benchmark for disposable, local CI containers only.
const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const origin=new URL(process.env.BROWSER_BASE_URL||'http://127.0.0.1:3000');
assert(origin.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(origin.hostname)&&origin.pathname==='/'&&!origin.username&&!origin.password&&!origin.search&&!origin.hash,'Benchmark is restricted to loopback');
const paths=['/api/health','/api/listings','/api/listings?kind=stock','/api/listings?sort=low','/api/listings?category=Mobilje','/api/listings?page=1'];
async function main(){
 const samples=[];let cursor=0;
 await Promise.all(Array.from({length:4},async()=>{for(;;){const n=cursor++;if(n>=48)return;const route=paths[n%paths.length],start=performance.now();
  const r=await fetch(new URL(route,origin),{redirect:'error',signal:AbortSignal.timeout(8000)});
  assert.equal(r.status,200,route+' status');
  const raw=await r.text();const bytes=Buffer.byteLength(raw);const json=JSON.parse(raw);
  if(route.startsWith('/api/listings')){assert(Array.isArray(json.listings));assert(json.listings.length<=24);assert(bytes<=256*1024,'Catalog payload exceeds 256 KiB budget');for(const l of json.listings){assert(!l.image||l.image==='/listing-image/'+l.id,'Unexpected embedded image');}}
  else assert.equal(json.ok,true);
  samples.push({route,ms:performance.now()-start,bytes});
 }}));
 const sorted=samples.map(x=>x.ms).sort((a,b)=>a-b),p95=sorted[Math.ceil(sorted.length*.95)-1];
 const report={requests:samples.length,concurrency:4,p95_ms:Math.round(p95),max_ms:Math.round(sorted.at(-1)),max_response_bytes:Math.max(...samples.map(s=>s.bytes))};
 console.log(JSON.stringify(report));assert(p95<3000,'Local smoke latency budget exceeded');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
