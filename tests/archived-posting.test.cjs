'use strict';
const test=require('node:test'),a=require('node:assert/strict'),B=require('../book'),{journalStore}=require('../storage');
const at=Date.UTC(2026,11,26,8),key='studio.practice.2';
const ev=(id,kind,amount,x={})=>({id,kind,amount,at,...x});
const opened=[ev('A','newAccount',1000,{name:'الف'}),ev('B','newAccount',600,{name:'ب'})];
const off=ev('off','accountMeta',0,{account:'A',archived:true}),on={...off,id:'on',archived:false};
const income=ev('i','income',300,{account:'A'}),closed=[...opened,off];
const fixture=events=>{
 const map=new Map([[key,JSON.stringify({events})]]);
 return journalStore({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},null,B);
};
for(const e of [income,{...income,kind:'expense'},{...income,kind:'transfer',to:'B'},{...income,kind:'transfer',account:'B',to:'A'},{...income,kind:'balanceAdjust',direction:'income'},{...income,recurringId:'r',recurringMonth:16869}]){
 test('R03 reject '+e.kind+' '+e.account+(e.recurringId||''),()=>a.throws(()=>B.read([...closed,e],true),/بایگانی/));
}
test('R03 recorded order protects even backdated postings',()=>{
 const offLater={...off,at:at+86400000};
 a.throws(()=>B.read([...opened,offLater,{...income,at:offLater.at+1,effective:at}],true),/بایگانی/);
});
test('R03 reactivation, reversal and other account',()=>{
 for(const r of [on,ev('rev','reverse',0,{target:'off'})])a.equal(B.read([...closed,r,income],true).state.cash.A,1300);
 a.equal(B.read([...closed,{...income,account:'B'}],true).state.cash.B,900);
});
test('R03 prior book stays readable and a new archived posting leaves storage unchanged',async()=>{
 const events=[...closed,income],v=fixture(events),raw=v.current(key);
 a.equal(v.parse(raw,key,true).book.state.cash.A,1300);
 await a.rejects(v.commit(key,raw,{events:[...events,{...income,id:'again'}]}),/بایگانی/);
 a.equal(v.current(key),raw);
 const result=await v.commit(key,raw,{events:[...events,{...income,account:'B',id:'ok'}]});
 a.equal(v.parse(result,key,true).book.state.cash.B,900);
});
test('R03 changed old amount is not grandfathered',async()=>{
 const v=fixture([...closed,income]),raw=v.current(key);
 await a.rejects(v.commit(key,raw,{events:[...closed,{...income,amount:301}]}),/بایگانی/);
 a.equal(v.current(key),raw);
});
