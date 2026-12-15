'use strict';
const {Worker,MessageChannel,receiveMessageOnPort}=require('node:worker_threads'),path=require('node:path');
function open(){const {port1,port2}=new MessageChannel();const worker=new Worker(path.join(__dirname,'postgres-worker.cjs'),{workerData:{port:port2},transferList:[port2]});worker.unref();port1.unref();
function rpc(mode,text='',args=[]){const flag=new Int32Array(new SharedArrayBuffer(4));port1.postMessage({mode,text,args,flag});if(Atomics.wait(flag,0,0,25000)==='timed-out'){console.error('Database request timed out; stopping process to avoid uncertain transaction state');process.exit(1)}let packet;for(let i=0;i<100&&!packet;i++){packet=receiveMessageOnPort(port1);if(!packet)Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,1)}if(!packet){console.error('Database worker response unavailable');process.exit(1)}const r=packet.message;if(!r.ok){if(r.broken){console.error('Database connection lost; restarting');process.exit(1)}const e=Error('PostgreSQL query failed: '+r.error);if(r.error==='23505')e.status=409;throw e}return r.value}
rpc('exec','SELECT 1');return {exec:text=>rpc('exec',text),prepare:text=>({all:(...args)=>rpc('all',text,args),get:(...args)=>rpc('get',text,args)??undefined,run:(...args)=>rpc('run',text,args)}),close(){rpc('close');port1.close();worker.terminate()}}
}
module.exports={open};
