'use strict';
const test=require('node:test'),a=require('node:assert/strict'),P=require('../protection'),B=require('../book'),{journalStore}=require('../storage');
test('IP04 authenticated migration storage failure must not look like a bad password',async()=>{
 const pw=crypto.randomUUID(),key='studio.practice.2';
 const books={[key]:'{"events":[]}', 'studio.sandbox.1':'{"events":[]}'};
 const {text}=await P.create(pw,books);
 let writes=0;
 const device={getItem:()=>text,setItem:()=>{writes++;throw new DOMException('test','QuotaExceededError')}};
 const v=journalStore(device,{...P,journalFormat:'synthetic-future-version'},B);
 await a.rejects(v.enter(crypto.randomUUID()),e=>e.code!=='UPGRADE_STORAGE');a.equal(writes,0);
 await a.rejects(v.enter(pw),e=>e.code==='UPGRADE_STORAGE'&&/فضا/.test(e.message));
 a.equal(writes,1);a.equal(v.current(key),null);
});
