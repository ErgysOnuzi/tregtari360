'use strict';
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild');
const root=path.resolve(__dirname,'../..'),out=path.join(__dirname,'www'),origin='https://tregtari360.ergys.dev';
function replace(source,anchor,replacement){if(!source.includes(anchor))throw Error('Mobile source contract changed: '+anchor);return source.replace(anchor,replacement)}
async function main(){
  fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(path.join(out,'assets'),{recursive:true});
  for(const name of fs.readdirSync(path.join(root,'assets'))){if(/^[a-z0-9_-]+\.(webp|svg|png)$/i.test(name)&&fs.statSync(path.join(root,'assets',name)).isFile())fs.copyFileSync(path.join(root,'assets',name),path.join(out,'assets',name))}
  fs.copyFileSync(path.join(root,'style.css'),path.join(out,'style.css'));
  fs.copyFileSync(path.join(root,'offline.html'),path.join(out,'offline.html'));
  let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const csp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: "+origin+"; connect-src 'self' "+origin+"; object-src 'none'; base-uri 'none'; form-action 'self'; frame-src 'none'";
  html=replace(html,'<head>','<head><meta http-equiv="Content-Security-Policy" content="'+csp+'">');
  html=replace(html,'<link rel="manifest" href="/manifest.webmanifest">','');
  html=replace(html,'<script src="/app.js"></script>','<script src="/native-transport.bundle.js"></script><script src="/app.js"></script><script src="/native-runtime.bundle.js"></script>');
  fs.writeFileSync(path.join(out,'index.html'),html);
  let js=fs.readFileSync(path.join(root,'app.js'),'utf8');
  js=replace(js,'async function api(path,body){','async function api(path,body){return window.T360Native.request(path,body); /* native transport: web implementation is unreachable */ ');
  js=replace(js,"?l.image:'/assets/'","?window.T360Native.image(l.image):'/assets/'");
  js=replace(js,"if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('/sw.js').catch(()=>{});",'// Native assets are bundled; no service worker.');
  js=js.replaceAll('crypto.randomUUID()','window.T360Native.requestKey()');
  fs.writeFileSync(path.join(out,'app.js'),js);
  await esbuild.build({entryPoints:[path.join(__dirname,'native-transport.js')],bundle:true,platform:'browser',format:'iife',outfile:path.join(out,'native-transport.bundle.js'),minify:true});
  await esbuild.build({entryPoints:[path.join(__dirname,'native-runtime.js')],bundle:true,platform:'browser',format:'iife',outfile:path.join(out,'native-runtime.bundle.js'),minify:true});
  console.log('Bundled mobile assets. No server code, secrets or databases are included.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
