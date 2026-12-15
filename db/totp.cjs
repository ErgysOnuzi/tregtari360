'use strict';
const crypto=require('node:crypto');
function key(encoded){const k=Buffer.from(encoded,'base64');if(k.length!==32)throw Error('ADMIN_2FA_KEY must be 32 random bytes, base64 encoded');return k}
function encrypt(secret,encoded){const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key(encoded),iv);const data=Buffer.concat([c.update(secret),c.final()]);return [iv,c.getAuthTag(),data].map(x=>x.toString('base64')).join('.')}
function decrypt(value,encoded){const [iv,tag,data]=value.split('.').map(x=>Buffer.from(x,'base64'));const d=crypto.createDecipheriv('aes-256-gcm',key(encoded),iv);d.setAuthTag(tag);return Buffer.concat([d.update(data),d.final()])}
function base32(bytes){const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let v=0,n=0,out='';for(const b of bytes){v=(v<<8)|b;n+=8;while(n>=5){out+=alphabet[(v>>>(n-5))&31];n-=5}}if(n)out+=alphabet[(v<<(5-n))&31];return out}
function tokenAt(secret,step){const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(step));const h=crypto.createHmac('sha1',secret).update(b).digest(),i=h[h.length-1]&15;return ((h.readUInt32BE(i)&0x7fffffff)%1000000).toString().padStart(6,'0')}
function check(secret,code,ms,last){if(!/^\d{6}$/.test(code))return null;const step=Math.floor(ms/30000);for(const i of [step,step-1,step+1]){if(i>last&&i>=0&&crypto.timingSafeEqual(Buffer.from(tokenAt(secret,i)),Buffer.from(code)))return i}return null}
module.exports={key,encrypt,decrypt,base32,tokenAt,check};
