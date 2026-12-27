'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {journalStore}=require('../storage'),B=require('../book');
const key='studio.practice.2';
function fixture(format){
 let text='old',writes=0,cleanup=0,checked=0,ready=false;
 const codec={journalFormat:'studio-journal-2',envelope:()=>({format}),
  unlock:async()=>({session:{},books:{[key]:'{"events":[]}', 'studio.sandbox.1':'{"events":[]}'}}),
  pack:async()=>'new'};
 const store={getItem:()=>text,setItem:(k,v)=>{writes++;text=v},upgrade:()=>{writes++},clearBioKeys:()=>{cleanup++}};
 const gate=async()=>{checked++;if(!ready)throw Object.assign(Error('test worker'),{code:'OFFLINE_MIGRATION'})};
 const vault=journalStore(store,codec,B,gate);
 return {vault,enable:()=>{ready=true},stats:()=>[text,writes,cleanup,checked]};
}
test('IP03 stale shell blocks before any migration or key cleanup, retry on a ready shell succeeds',async()=>{
 const f=fixture('studio-journal-1');
 await a.rejects(f.vault.enter('synthetic'),{code:'OFFLINE_MIGRATION'});
 a.deepEqual(f.stats(),['old',0,0,1]);a.equal(f.vault.current(key),null);
 f.enable();await f.vault.enter('synthetic');a.deepEqual(f.stats(),['new',2,1,2]);
});
test('IP03 current format does not depend on network or worker probes for unlock',async()=>{
 const f=fixture('studio-journal-2');await f.vault.enter('synthetic');a.equal(f.stats()[3],0);
});
