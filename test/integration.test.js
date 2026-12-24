import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
test('site, RSVP, admin, gifts, Pix reservation and reconciliation',async()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'tl-'));const child=spawn(process.execPath,['server.js'],{env:{...process.env,DATA_DIR:dir,PORT:'0',ADMIN_PASSWORD:'test-only-strong'},stdio:['ignore','pipe','pipe']});let output='';
 try{
 const port=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('startup timeout '+output)),5000);child.stdout.on('data',d=>{output+=d;const m=output.match(/http:\/\/localhost:(\d+)/);if(m){clearTimeout(timer);resolve(m[1])}});child.on('exit',()=>{clearTimeout(timer);reject(Error('server exited'))})});
 const base='http://127.0.0.1:'+port;let cookie='';
 async function send(p,b,auth=false){return fetch(base+p,{method:b===undefined?'GET':'POST',headers:{...(b===undefined?{}:{'Content-Type':'application/json'}),...(auth?{Cookie:cookie}:{})},...(b===undefined?{}:{body:JSON.stringify(b)})})}
 assert.equal((await send('/')).status,200);assert.equal((await send('/admin')).status,200);assert.equal((await send('/api/admin/data')).status,401);
 assert.equal((await send('/api/rsvp',{name:'Teste',contact:'test@example.invalid',attendance:'yes',guests:2})).status,201);
 const login=await send('/api/login',{password:'test-only-strong'});assert.equal(login.status,200);cookie=login.headers.get('set-cookie').split(';')[0];
 assert.equal((await send('/api/admin/settings',{pixKey:'test-key-not-real',pixRecipient:'Teste'},true)).status,200);
 assert.equal((await send('/api/admin/gifts',{title:'Teste',description:'Teste',price:15000,quantity:1,category:'Teste'},true)).status,200);
 const {items}=await (await send('/api/gifts')).json();assert.equal(items.length,1);
 const reservation=await send('/api/orders',{id:items[0].id,name:'Pessoa',contact:'example.invalid'});assert.equal(reservation.status,201);const order=await reservation.json();assert.equal(order.amount,15000);
 assert.equal((await send('/api/orders',{id:items[0].id,name:'Pessoa 2',contact:'example.invalid'})).status,409);
 assert.equal((await send('/api/admin/order',{id:order.id,status:'paid'},true)).status,200);
 const data=await (await send('/api/admin/data',undefined,true)).json();assert.equal(data.rsvps[0].guests,2);assert.equal(data.orders[0].status,'paid');assert.equal(data.gifts[0].available,0);
 assert.equal((await send('/api/admin/logout',{},true)).status,200);assert.equal((await send('/api/admin/data',undefined,true)).status,401);
 }finally{child.kill();await once(child,'exit').catch(()=>{});rmSync(dir,{recursive:true,force:true})}
});
