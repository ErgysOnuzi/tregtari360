import { Capacitor, CapacitorHttp } from '@capacitor/core';
const origin = 'https://tregtari360.ergys.dev';
if (!Capacitor.isNativePlatform()) throw new Error('Tregtari360 native transport requires Android or iOS');
async function request(path, body) {
  if (typeof path !== 'string' || !/^[a-zA-Z0-9_/-]+(?:\?[^#]*)?$/.test(path)) throw new Error('Invalid API path');
  const url = new URL('/api/' + path, origin);
  if (url.origin !== origin || !url.pathname.startsWith('/api/')) throw new Error('Invalid API destination');
  const response = await CapacitorHttp.request({
    url: url.href, method: body === undefined ? 'GET' : 'POST',
    headers: { Accept: 'application/json', ...(body === undefined ? {} : {'Content-Type':'application/json'}) },
    ...(body === undefined ? {} : {data:body}),
    responseType:'json', disableRedirects:true, connectTimeout:15000, readTimeout:30000
  });
  if (response.url && new URL(response.url).origin !== origin) throw new Error('Unexpected API origin');
  let data = response.data;
  if (typeof data === 'string') { try { data = JSON.parse(data); } catch { throw new Error('Serveri nuk është i disponueshëm.'); } }
  if (response.status < 200 || response.status >= 300) throw Object.assign(new Error(data?.error || 'Gabim në lidhje'),{status:response.status});
  if (!data || typeof data !== 'object') throw new Error('Invalid server response');
  return data;
}
function image(path){return /^\/listing-image\/\d+$/.test(path)?origin+path:path;}
Object.defineProperty(window,'T360Native',{value:Object.freeze({request,image}),writable:false,configurable:false});
