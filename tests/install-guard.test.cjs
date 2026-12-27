'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {journalStore}=require('../storage'),P=require('../protection'),B=require('../book');
const keys=['studio.sandbox.1','studio.practice.2'],bundle=Object.fromEntries(keys.map(k=>[k,'{"events":[]}']));
for(const mode of ['unconfirmed','invalid','changed','quota','abort','ok']){
 test('IP01 preserve drafts until verified install '+mode,async()=>{
  const map=new Map(keys.map((k,i)=>[k,JSON.stringify({events:[{kind:'newAccount',at:10,id:'d',amount:12+i,name:'نمونه'}]})]));
  const before=keys.map(k=>map.get(k)),ctrl=new AbortController(),pw=crypto.randomUUID();
  let wrote=false,early=false;
  const device={getItem:k=>map.get(k)??null,setItem:(k,v)=>{
   if(mode==='quota')throw new DOMException('synthetic','QuotaExceededError');
   wrote=true;map.set(k,v);
  },removeItem:k=>{if(!wrote)early=true;map.delete(k)}};
  const codec={...P,async create(...args){
   if(mode==='abort')ctrl.abort();
   if(mode==='changed'){before[1]+=' ';map.set(keys[1],before[1])}
   return P.create(...args);
  }};
  const v=journalStore(device,codec,B);
  const op=v.install(pw,mode==='invalid'?{}:bundle,ctrl.signal,mode==='unconfirmed'?undefined:before.slice());
  if(mode==='ok'){
   await op;a.ok(v.secured());a.ok(!early);a.ok(keys.every(k=>!map.has(k)));
   v.drop();await v.enter(pw);for(const k of keys)a.equal(v.current(k),bundle[k]);
  }else{
   await a.rejects(op);a.ok(!wrote&&!early);a.deepEqual(keys.map(k=>map.get(k)),before);a.ok(!v.secured());
  }
 });
}
