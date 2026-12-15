'use strict';
const production='https://tregtari360.ergys.dev',local='http://127.0.0.1:3000';
function destination(args,packaged){return !packaged&&args.includes('--local')?local:production}
function allowed(raw,origin){try{const u=new URL(raw);return u.origin===origin&&!u.username&&!u.password&&(u.protocol==='https:'||(origin===local&&u.protocol==='http:'))}catch{return false}}
function downloadAllowed(raw,origin){try{const u=new URL(raw);return allowed(raw,origin)||(u.protocol==='blob:'&&u.origin===origin)}catch{return false}}
module.exports={production,local,destination,allowed,downloadAllowed};
