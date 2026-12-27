'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {journalStore}=require('../storage'),P=require('../protection'),B=require('../book');
const personal='studio.practice.2',other='studio.sandbox.1';
const fixture=(n=3100)=>({[other]:'{"events":[]}',[personal]:JSON.stringify({events:[{id:'bank',name:'مصنوعی',kind:'newAccount',amount:n,at:100}]})});
async function setup(pw=crypto.randomUUID()){
 const data=new Map();
 let saved;
 const device={getItem:k=>data.get(k)??null,setItem(k,v){const old=data.get(k);if(!old||JSON.parse(old).pass.salt!==JSON.parse(v).pass.salt)saved=null;data.set(k,v)},
  removeItem:k=>data.delete(k),directId:()=>saved?.id,readDirect:async()=>structuredClone(saved),
  enableDirect:async(key,signal)=>{if(signal?.aborted)throw Error();saved=structuredClone({id:crypto.randomUUID(),key})},
  disableDirect:async()=>{saved=null}};
 const fresh=()=>journalStore(device,P,B),v=fresh();
 await v.install(pw,fixture());
 return {device,pw,v,fresh,data,raw:()=>data.get(v.vaultKey)};
}
test('SEC01 full replacement must authenticate the destination before touching any journal',async()=>{
 const {pw,v,raw}=await setup(),before=raw();
 await a.rejects(v.replaceAll(crypto.randomUUID(),fixture(9900)));
 a.equal(raw(),before);a.equal(v.current(personal),fixture()[personal]);
 await v.replaceAll(pw,fixture(9900));a.deepEqual((await P.unlock(pw,raw())).books,fixture(9900));
});
test('SEC02 full portable copy can use an independent strong password even with a local PIN',async()=>{
 const {pw,v,raw}=await setup('۱۲۳۴'),original=raw(),filePw=crypto.randomUUID();
 await a.rejects(v.exportAll(pw,'abcd'));
 await a.rejects(v.exportAll(crypto.randomUUID(),filePw));
 const file=await v.exportAll(pw,filePw);
 a.equal(raw(),original);a.equal(JSON.parse(file).bio,null);
 await a.rejects(P.unlock(pw,file));a.deepEqual((await P.unlock(filePw,file)).books,fixture());
 a.notEqual(JSON.parse(file).pass.salt,JSON.parse(original).pass.salt);
});
test('SEC03 direct access is opt-in, password confirmed, local only and revocable',async()=>{
 const {pw,v,raw,fresh,device}=await setup(),before=raw();
 a.equal(v.direct(),false);
 await a.rejects(v.enableDirect(crypto.randomUUID()));a.equal(v.direct(),false);
 await a.rejects(v.enableDirect(pw,AbortSignal.abort()));a.equal(v.direct(),false);
 await v.enableDirect(pw);a.equal(v.direct(),true);
 const d=await device.readDirect();a.equal(d.key.extractable,false);
 a.deepEqual(Object.keys(d).sort(),['id','key']);a.equal(raw(),before);
 const x=fresh();const checked=await x.enterDirect(undefined,personal);
 a.equal(checked.book.summary.net,3100);a.equal(x.current(personal),fixture()[personal]);
 await a.rejects(x.verify(crypto.randomUUID()));await a.rejects(x.pairDevice());
 const f=await x.exportAll(pw);a.deepEqual(Object.keys(JSON.parse(f)).sort(),['bio','data','format','pass']);
 await x.disableDirect();x.drop();await a.rejects(x.enterDirect());a.equal(x.current(personal),null);
 await x.enter(pw);a.equal(x.current(personal),fixture()[personal]);
});
test('SEC04 denied, stale, mismatched and cancelled direct opens keep the vault closed',async()=>{
 const {pw,v,fresh,device,raw,data}=await setup();
 await v.enableDirect(pw);const d=await device.readDirect(),before=raw();
 const x=fresh();await a.rejects(x.enterDirect(AbortSignal.abort()));a.equal(x.current(personal),null);
 data.set(v.vaultKey,(await P.create(pw,fixture(5000))).text);
 await a.rejects(x.enterDirect());a.equal(x.current(personal),null);
 data.set(v.vaultKey,before);
 device.readDirect=async()=>({...d,id:crypto.randomUUID()});
 await a.rejects(x.enterDirect());a.equal(x.current(personal),null);
 device.readDirect=async()=>{throw Error('unavailable')};
 await a.rejects(x.enterDirect());a.equal(raw(),before);
 await x.enter(pw);a.equal(x.current(personal),fixture()[personal]);
});
test('SEC05 direct saves preserve encryption, password rotation and replacement revoke access',async()=>{
 const {pw,v,fresh,raw}=await setup();
 await v.enableDirect(pw);v.drop();const x=fresh();await x.enterDirect();
 const r=JSON.parse(x.current(personal));
 r.events.push({id:'i',kind:'income',amount:221,at:101,account:'bank',note:'synthetic-private'});
 await x.commit(personal,x.current(personal),r);
 a.equal(raw().includes('synthetic-private'),false);
 const y=fresh();a.equal((await y.enterDirect(undefined,personal)).book.summary.net,3321);
 const next=crypto.randomUUID();await y.change('password',pw,next);
 a.equal(y.direct(),false);await a.rejects(P.unlock(pw,raw()));a.deepEqual(JSON.parse((await P.unlock(next,raw())).books[personal]),r);
 await y.enableDirect(next);await y.replaceAll(next,fixture(5151));a.equal(y.direct(),false);
 await a.rejects(fresh().enterDirect());a.deepEqual((await P.unlock(next,raw())).books,fixture(5151));
});
