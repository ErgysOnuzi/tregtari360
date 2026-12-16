'use strict';
// Non-mutating deployment acceptance checks. No account creation or secrets.
const assert=require('node:assert/strict');
async function main(){
 const base=new URL(process.env.T360_SITE_URL||'');
 const local=process.env.T360_ACCEPTANCE_LOCAL_TEST==='1';
 const stagingNoMail=process.env.T360_ACCEPTANCE_STAGING_NO_MAIL==='1';
 assert(base.pathname==='/'&&!base.search&&!base.hash&&!base.username&&!base.password,'Set an origin without credentials or path');
 assert(local?base.protocol==='http:'&&['localhost','127.0.0.1'].includes(base.hostname):base.protocol==='https:','HTTPS required outside loopback CI');
 const expected=local?'sqlite':'postgres',canonical=local?new URL(process.env.T360_EXPECTED_PUBLIC_URL||'https://example.test').origin:base.origin;
 let count=0;
 async function get(path,status,validate){
  const r=await fetch(new URL(path,base),{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'Cache-Control':'no-cache'}});
  try{assert((Array.isArray(status)?status:[status]).includes(r.status),path+' unexpected HTTP '+r.status);if(validate)await validate(r);count++;console.log('PASS '+path)}finally{if(r.body&&!r.bodyUsed)await r.body.cancel()}
 }
 const noStore=r=>assert(/(?:^|,|\s)no-store(?:$|,|\s)/i.test(r.headers.get('cache-control')||''),'Private API response must not be cached');
 await get('/',200,async r=>{
  assert(/text\/html/i.test(r.headers.get('content-type')||''),'Expected HTML');
  assert((r.headers.get('x-content-type-options')||'').toLowerCase()==='nosniff','Missing nosniff');
  const csp=r.headers.get('content-security-policy')||'';
  assert(csp.includes("default-src 'self'")&&csp.includes("frame-ancestors 'none'")&&csp.includes("object-src 'none'"),'Missing restrictive CSP');
  assert((r.headers.get('x-frame-options')||'').toUpperCase()==='DENY','Missing frame protection');
  if(!local)assert(/max-age=[1-9]\d*/i.test(r.headers.get('strict-transport-security')||''),'Missing HSTS');
  const html=await r.text();assert(/Tregtari360|T360/.test(html),'Wrong application served');assert(html.includes('<link rel="canonical" href="'+canonical+'/">'),'Wrong homepage canonical URL');assert(html.includes('property="og:url" content="'+canonical+'/">'),'Wrong homepage social URL');
 });
 await get('/api/health',200,async r=>{noStore(r);const b=await r.json();assert(b.ok===true&&b.database===expected,'Unhealthy or wrong database backend')});
 await get('/api/me',200,async r=>{noStore(r);const b=await r.json();assert(b.user===null,'Anonymous endpoint leaked an identity');if(!local){if(stagingNoMail)assert(b.requireVerified===false&&b.emailEnabled===false&&b.bankTransferOnly===true,'Staging no-mail mode does not match the deployed configuration');else assert(b.requireVerified===true&&b.emailEnabled===true&&b.bankTransferOnly===true,'Verified email or bank-transfer-only mode is not enabled')}});
 for(const p of ['/api/admin','/api/dashboard','/api/threads','/api/notifications'])await get(p,[401,403],noStore);
 for(const p of ['/.env','/server.js','/data/market.sqlite','/package.json','/db/postgres.cjs','/deploy/RELEASE.md'])await get(p,[403,404]);
 await get('/manifest.webmanifest',200,async r=>{const b=await r.json();assert(b.name&&b.start_url,'Invalid application manifest')});
 await get('/sw.js',200,r=>assert(/javascript/i.test(r.headers.get('content-type')||''),'Invalid worker content type'));
 await get('/robots.txt',200,async r=>assert((await r.text()).includes('Sitemap: '+canonical+'/sitemap.xml'),'Wrong public sitemap origin'));
 await get('/sitemap.xml',200,async r=>assert((await r.text()).includes('<loc>'+canonical+'/</loc>'),'Wrong canonical origin'));
 console.log('PASS '+count+' checks. '+(stagingNoMail?'Staging no-mail mode verified; email delivery and production launch gates are still disabled. ':'')+'Email delivery, authenticated trading, restoration and proxy rate limits require separate tests.');
}
main().catch(e=>{console.error('Deployment acceptance failed: '+(e instanceof TypeError?'Network or configuration error':e.message));process.exitCode=1});
