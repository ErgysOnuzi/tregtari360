'use strict';
const {app,BrowserWindow,Menu,session}=require('electron');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const {destination,allowed,downloadAllowed}=require('./policy.cjs');
const origin=destination(process.argv,app.isPackaged),offline=pathToFileURL(path.join(__dirname,'offline.html')).href;
let main=null,offlineMode=false,sessionConfigured=false;
function openMarketplace(){if(!main||main.isDestroyed())return;offlineMode=false;main.loadURL(origin+'/').catch(()=>showOffline())}
function showOffline(){if(!main||main.isDestroyed()||offlineMode)return;offlineMode=true;main.loadFile(path.join(__dirname,'offline.html')).catch(()=>{})}
function installMenu(){Menu.setApplicationMenu(Menu.buildFromTemplate([
 {label:'Tregtari360',submenu:[{label:'Home / Ballina',accelerator:'CmdOrCtrl+H',click:openMarketplace},{label:'Reconnect / Rilidhu',accelerator:'CmdOrCtrl+R',click:openMarketplace},{label:'Print / Printo',accelerator:'CmdOrCtrl+P',click:()=>{if(main&&!offlineMode)main.webContents.print({silent:false})}},{type:'separator'},{role:'quit'}]},
 {label:'Edit',submenu:[{role:'undo'},{role:'redo'},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},
 {label:'View',submenu:[{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'},{role:'togglefullscreen'}]}
]))}
function createWindow(){
 const ses=session.fromPartition('persist:t360-desktop');
 if(!sessionConfigured){sessionConfigured=true;
 ses.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
 ses.setPermissionCheckHandler(()=>false);
 ses.on('will-download',(_event,item)=>{if(!downloadAllowed(item.getURL(),origin)){item.cancel();return}item.setSaveDialogOptions({title:'Save Tregtari360 document'});});
 }
 main=new BrowserWindow({width:1280,height:860,minWidth:420,minHeight:540,title:'Tregtari360',backgroundColor:'#ffffff',show:false,webPreferences:{session:ses,nodeIntegration:false,nodeIntegrationInWorker:false,nodeIntegrationInSubFrames:false,contextIsolation:true,sandbox:true,webSecurity:true,allowRunningInsecureContent:false,webviewTag:false,devTools:!app.isPackaged}});
 const wc=main.webContents;
 wc.setWindowOpenHandler(()=>({action:'deny'}));
 wc.on('will-attach-webview',e=>e.preventDefault());
 const guard=(event,target)=>{const url=event.url||(typeof target==='string'?target:target?.url);if(!allowed(url,origin)&&url!==offline)event.preventDefault()};
 wc.on('will-navigate',guard);wc.on('will-redirect',guard);
 wc.on('will-frame-navigate',(event,details)=>{if(event.isMainFrame===false||details?.isMainFrame===false)event.preventDefault();else guard(event,details)});
 wc.on('did-fail-load',(_event,code,_desc,_url,isMainFrame)=>{if(isMainFrame&&code!==-3)showOffline()});
 wc.on('did-finish-load',()=>{if(!main?.isDestroyed())main.show()});
 main.on('closed',()=>{main=null;offlineMode=false});installMenu();openMarketplace();
}
if(!app.requestSingleInstanceLock())app.quit();else{
 app.on('second-instance',()=>{if(main){if(main.isMinimized())main.restore();main.focus()}});
 app.whenReady().then(()=>{app.setAppUserModelId('dev.ergys.tregtari360');createWindow();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow()})});
 app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
}
