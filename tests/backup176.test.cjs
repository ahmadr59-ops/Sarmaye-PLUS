'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {journalStore}=require('../storage.js'),B=require('../book.js'),P=require('../protection.js');
const key='studio.practice.2',pw=crypto.randomUUID();
function store(){
 const map=new Map();
 return journalStore({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)},P,B);
}
const bank={id:'one',name:'نمونه بانک',kind:'newAccount',amount:2555.5,at:Date.now()-1};
test('full backup round trip with prior records and a receipt, no overwrite or biometric binding',async()=>{
 const saved=store(),fresh=store();
 await saved.enable(pw,key,null,{events:[bank]});
 const entry={kind:'expense',amount:5.1,id:'x',account:'one',receipt:'a'.repeat(64),at:Date.now()};
 const events=[bank,entry],previous={events:[bank],at:Date.now()};
 const result=await saved.commit(key,saved.current(key),{events,previous},undefined,true);
 a.equal(result.book.summary.cash,2550.4);
 await a.rejects(saved.exportAll('incorrect-password'));
 const text=await saved.exportAll(pw);
 a.ok(!text.includes('نمونه بانک'));a.equal(JSON.parse(text).bio,null);
 const {books}=await P.unlock(pw,text);
 const pw2=crypto.randomUUID();
 await fresh.install(pw2,books);
 a.equal(fresh.current(key),saved.current(key));a.equal(fresh.current('studio.sandbox.1'),saved.current('studio.sandbox.1'));
 await a.rejects(fresh.install(pw2,books));fresh.drop();
 await a.rejects(fresh.enter(pw));await fresh.enter(pw2);
 a.deepEqual(JSON.parse(fresh.current(key)),{events,previous});
 const tampered=JSON.parse(text);tampered.data.ct=tampered.data.ct.slice(4);
 await a.rejects(P.unlock(pw,JSON.stringify(tampered)));
});
test('one invalid book or aborted install leaves empty destination untouched',async()=>{
 const dest=store(),example={'studio.sandbox.1':'{"events":[]}',[key]:JSON.stringify({events:[bank]})};
 for(const v of [{}, {...example,unknown:'{}'},{...example,[key]:'{"events":[null]}'},{...example,'studio.plus.import.1':'{"events":[]}'}]){
  await a.rejects(dest.install(pw,v));a.ok(dest.empty());
 }
 const c=new AbortController();c.abort();await a.rejects(dest.install(pw,example,c.signal));a.ok(dest.empty());
});
