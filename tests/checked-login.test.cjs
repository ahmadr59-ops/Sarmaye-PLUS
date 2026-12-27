'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {journalStore}=require('../storage'),P=require('../protection'),B=require('../book');
const personal='studio.practice.2',other='studio.sandbox.1';
const events=[{kind:'newAccount',id:'A',at:10,amount:1500,name:'نمونه'}];
function store(){
 const data=new Map(),reads=[];
 const v=journalStore({getItem:k=>data.get(k)??null,setItem:(k,x)=>data.set(k,x)},P,{...B,read:(e,...args)=>{reads.push(e[0]?.id||'other');return B.read(e,...args)}});
 return {v,data,reads};
}
test('IP02 hand off the authenticated view of the selected journal without skipping other books',async()=>{
 const {v,data,reads}=store(),pw=crypto.randomUUID();
 const books={[personal]:JSON.stringify({events}),[other]:'{"events":[]}'};
 data.set(v.vaultKey,(await P.create(pw,books)).text);
 const result=await v.enter(pw,undefined,personal);
 a.deepEqual(reads,['other','A']);a.equal(result?.key,personal);
 a.equal(result.text,v.current(personal));a.deepEqual(result.record.events,events);
 a.equal(result.book.summary.net,1500);v.drop();a.equal(v.current(personal),null);
 const wrong=crypto.randomUUID();
 await a.rejects(v.enter(wrong,undefined,personal));a.equal(v.current(personal),null);
 const c=new AbortController();c.abort();
 await a.rejects(v.enter(pw,c.signal,personal));a.equal(v.current(personal),null);
});
test('IP02 invalid nonselected journal prevents all access',async()=>{
 const {v,data}=store(),pw=crypto.randomUUID();
 const books={[other]:'{"events":[]}',[personal]:'{"events":[null]}'};
 data.set(v.vaultKey,(await P.create(pw,books)).text);
 await a.rejects(v.enter(pw,undefined,other));a.equal(v.current(other),null);
});
