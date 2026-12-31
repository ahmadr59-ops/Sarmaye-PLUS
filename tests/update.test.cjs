'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const read=name=>fs.readFileSync(__dirname+'/../'+name);
const root='https://ahmadr59-ops.github.io/Sarmaye-PLUS/';
function worker(source=read('sw.js').toString(),scope=root){
 const handlers={},log=[];
 const self={registration:{scope},navigator:{onLine:true},clients:{claim:async()=>log.push('claim')},
   addEventListener:(k,fn)=>handlers[k]=fn,skipWaiting:async()=>log.push('skip')};
 const fetch=async request=>{log.push(request.url);return new Response('stale 15.1')};
 vm.runInNewContext(source,{self,fetch,crypto,URL,atob,Response,AbortController,setTimeout,clearTimeout});
 function run(k,args={}){
   let task;
   handlers[k]({...args,waitUntil:t=>task=t,respondWith:t=>task=t});
   return task;
 }
 const get=(name,mode='cors',extra={})=>run('fetch',{request:{method:'GET',url:scope+name,headers:new Headers(),mode,...extra}});
 return {self,run,get,log};
}
const html=read('index.html').toString();
const files=[...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map(m=>m[1]);
const tag=files.find(n=>n.startsWith('offline.js?')).slice('offline.js'.length);
test('verified public release activates without closing other windows',async()=>{
 const w=worker();await w.run('install');await w.run('activate');assert.deepEqual(w.log,['skip','claim']);
});
test('a damaged bundle cannot replace the running worker',async()=>{
 const w=worker(read('sw.js').toString().replace(read('ui.js').toString('base64'),'AA=='));
 await assert.rejects(w.run('install'));assert.deepEqual(w.log,[]);
});
test('public launch with stale network cache gets one consistent release',async()=>{
 const w=worker();
 for(const n of ['',tag,'?v=25.2','index.html?v=25.2','?v=25.1','index.html?v=25.1','?v=25.0','index.html?v=25.0','?v=24.9','index.html?v=24.9','?v=24.8','index.html?v=24.8','?v=24.7','index.html?v=24.7','?v=24.6','index.html?v=24.6','index.html','index.html'+tag,'?v=16.0','index.html?v=16.0','?v=16.1','index.html?v=16.1','?v=16.2','index.html?v=16.2','?v=16.3','index.html?v=16.3','?v=17.0','index.html?v=17.0','?v=17.5','index.html?v=17.5','?v=17.5.1','index.html?v=17.5.1','?v=17.6','index.html?v=17.6','?v=18.0','index.html?v=18.0','?v=18.1','index.html?v=18.1','?v=18.2','index.html?v=18.2','?v=19.0','index.html?v=19.0','?v=19.1','index.html?v=19.1','?v=20.0','index.html?v=20.0','?v=21.0','index.html?v=21.0','?v=21.1','index.html?v=21.1','?v=21.2','index.html?v=21.2','?v=21.3','index.html?v=21.3','?v=21.4','index.html?v=21.4','?v=21.5','index.html?v=21.5','?v=21.6','index.html?v=21.6','?v=21.7','index.html?v=21.7','?v=21.8','index.html?v=21.8','?v=21.9','index.html?v=21.9'])assert.equal(await (await w.get(n,'navigate')).text(),html);
 for(const n of files.filter(n=>/\.(js|css)/.test(n))){
   assert.ok(n.endsWith(tag));
   assert.deepEqual(Buffer.from(await (await w.get(n)).arrayBuffer()),read(n.split('?')[0]));
 }
 assert.deepEqual(w.log,[]);
});
test('airplane mode covers every dependency of the release link',async()=>{
 const w=worker();w.self.navigator.onLine=false;
 assert.equal(await (await w.get(tag,'navigate')).text(),html);
 for(const n of files)assert.deepEqual(Buffer.from(await (await w.get(n)).arrayBuffer()),read(n.split('?')[0]));
 assert.deepEqual(w.log,[]);
});
test('strict paths, scope and request limits',()=>{
 const w=worker();
 for(const n of ['?auth=1','backup.json','ui.js?v=99','sw.js','ui.js'+tag+'&other=1','../Sarmaye-APP/','review.html']){
   for(const mode of ['cors','navigate'])assert.equal(w.get(n,mode),undefined);
 }
 for(const extra of [{method:'POST'},{headers:new Headers({Authorization:'fixture'})},{headers:new Headers({Range:'bytes=0-1'})}]){
   assert.equal(w.get('ui.js'+tag,'cors',extra),undefined);
 }
});
test('other hosts keep their authentication response',async()=>{
 const w=worker(undefined,'https://private.example.test/app/');
 await w.run('install');assert.deepEqual(w.log,[]);
 assert.equal(await (await w.get('','navigate')).text(),'stale 15.1');
});
