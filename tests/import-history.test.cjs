'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const B=require('../book'),P=require('../protection'),store=require('../storage').journalStore({},P,B);
const row=(id,kind,amount,extra)=>({id,at:1,kind,amount,...extra});
const bank=(id,entry,direction,amount)=>row(id,'bankRecord',amount,{entry,direction,account:'a'});
const base=[row('a','newAccount',0,{name:'Test'}),bank('first','opening','expense',6),bank('paid','rent','income',40),bank('again','excluded','income',40),bank('reconcile','adjustment','income',3)];
const make=events=>({events,transfer:{version:1,id:crypto.randomUUID(),sample:true,historical:true,at:2,count:events.length,net:B.read(events,true).summary.net,covered:0,omitted:[],origins:[]}});
const parse=r=>store.parse(JSON.stringify(r),store.plusKey(true));
test('historic negative start, reconciliation and duplicate are restricted to a closed nonnegative snapshot',()=>{
 const r=make(base);
 parse(r);
 const b=B.read(base,true);
 a.equal(b.summary.cash,37);a.equal(b.state.income,0);a.equal(b.state.expense,0);
 a.throws(()=>parse(make(base.slice(0,2))));
 a.throws(()=>store.parse(JSON.stringify({events:base}),'studio.practice.2'));
 a.throws(()=>parse({...r,events:[...base,bank('future','operating','income',20)]}));
 a.throws(()=>parse({...r,events:[...base,{id:'rev',at:2,kind:'reverse',target:'again'}]}));
 a.throws(()=>parse({...r,events:[...base,row('future','expense',38,{account:'a'})]}));
 parse({...r,events:[...base,row('future','expense',10,{account:'a'})]});
});
test('historical lease receipts allocate once, without a second bank movement',()=>{
 const events=[...base,row('p','newPlace',60,{name:'Property',type:'res',owner:{total:150,partner:'B',share:40}}),
  row('l','lease',40,{start:{y:1402,m:1,d:1},term:2,property:'p',deposit:5,tenant:'A'}),
  row('r','priorRent',40,{lease:'l',property:'p'}),row('d','priorDeposit',5,{lease:'l',property:'p'})];
 parse(make(events));
 const {summary,state}=B.read(events,true);
 a.equal(summary.cash,37);a.equal(summary.partners,24);a.equal(summary.deposits,5);
 a.equal(state.income,16);a.equal(state.leases.p.paid,40);
 a.throws(()=>B.read([...events,row('d2','priorDeposit',1,{lease:'l',property:'p'})],true));
});
test('historic currency cost, custody and spending survive a protected restore',async()=>{
 const trade=(id,direction,amount,quantity)=>row(id,'priorFx',amount,{currency:'USD',direction,quantity,loc:'x'});
 const events=[...base,row('loc','custody',2,{locations:[{id:'x',name:'X'},{id:'y',name:'Y'}]}),trade('b','buy',90,300),trade('s','spend',30,100)];
 const r=make(events),pw=crypto.randomUUID();
 const file=await P.exportFile(pw,events,true,r.transfer);
 const {state,summary}=B.read(parse(await P.importFile(pw,file)).events,true);
 a.equal(summary.cash,37);a.equal(state.stock.x.USD,200);a.equal(state.qty.USD,200);
 a.equal(state.basis.USD,60);a.equal(state.expense,30);
 a.throws(()=>B.read([...events,trade('more','spend',60,201)],true));
});
