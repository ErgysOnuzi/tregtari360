import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { createTransport, imageURL, origin } from './transport-policy.mjs';
if (!Capacitor.isNativePlatform()) throw new Error('Tregtari360 native transport requires Android or iOS');
function requestKey(){if(typeof crypto.randomUUID==='function')return crypto.randomUUID();return Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('')}
Object.defineProperty(window,'T360Native',{value:Object.freeze({origin,request:createTransport(CapacitorHttp),image:imageURL,requestKey}),writable:false,configurable:false});
