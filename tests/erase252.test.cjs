'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {journalStore}=require('../storage.js'),B=require('../book.js'),P=require('../protection.js');
const {books}=require('./ux23-fixture.cjs');
const personal='studio.practice.2',imp='studio.plus.import.1',demo='studio.sandbox.1',pw=crypto.randomUUID();
async function fresh(){
 const map=new Map();
 let fail=false;
 const vault=journalStore({getItem:k=>map.get(k)??null,setItem:(k,v)=>{if(fail)throw Error('interrupted');map.set(k,v)},removeItem:k=>map.delete(k)},P,B);
 await vault.install(pw,books);
 return {vault,stored:()=>map.get(vault.vaultKey),fail:()=>{fail=true}};
}
test('252 failed write, wrong credential, stale data and cancellation leave every book intact',async()=>{
 const {vault:v,stored,fail}=await fresh(),before=stored();
 await a.rejects(v.eraseBook(imp,books[imp],pw+'wrong'));
 await a.rejects(v.eraseBook(imp,books[personal],pw));
 await a.rejects(v.eraseBook(demo,books[demo],pw));
 const c=new AbortController();c.abort();
 await a.rejects(v.eraseBook(imp,books[imp],pw,c.signal));
 fail();await a.rejects(v.eraseBook(imp,books[imp],pw),/interrupted/);
 a.equal(stored(),before);
 for(const [k,raw] of Object.entries(books))a.equal(v.current(k),raw);
});
test('252 personal erasure preserves other journals and their inbox key, portable backup and sign-in',async()=>{
 const {vault:v}=await fresh();
 const item=await v.inbox(imp,{a:1},true);
 await v.eraseBook(personal,books[personal],pw);
 const expected={...books,[personal]:JSON.stringify({events:[]})};
 v.drop();await v.enter(pw);
 for(const [k,raw] of Object.entries(expected))a.equal(v.current(k),raw);
 a.deepEqual(await v.inbox(imp,item,false),{a:1});
 const archive=await v.exportAll(pw);
 a.deepEqual((await P.unlock(pw,archive)).books,expected);
 await v.eraseBook(imp,books[imp],pw);
 a.equal(v.current(imp),null);
 await a.rejects(v.eraseBook(imp,books[imp],pw));
 a.equal(v.current(demo),books[demo]);
});
