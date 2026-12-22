'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const B=require('../book'),S=require('../score'),T=require('../trial'),M=require('../migration'),I=require('../intake');
const now=Date.UTC(2026,11,21,11),today=B.dayNumber(now),day=86400000;
const e=(id,kind,amount,extra={},ago=0)=>({id,kind,amount,at:now-ago*day,...extra});
const bank=e('a','newAccount',10000000.1,{name:'حساب'},9),account='a';
const W=require('../wealth');
const project=events=>{
 const book=B.read(events,true),idx=W.build(book,true,r=>scope(r));
 return (start,end,section)=>{
  const q=idx.range(start,end,section),r=W.summarize(q);
  if(!r)return {line:[]};
  const {b}=r,prev=idx.range(2*start-end-1,start-1,section);
  return {...r,line:r.series.slice(r.start,end+1).map(p=>({value:p.net})),
   net:b.net,t:b.pos.t,s:B.closing(book.rows,true,end),unrealized:b.raw.fx-b.pos.basis,
   v:S.performance(r.rows),prev:S.performance(prev.rows)};
 };
};
const scope=r=>['mark','newPlace','deposit','refund','repair','rent'].includes(r.kind)?'property':['buy','sell','rate'].includes(r.kind)?'exchange':'finance';
test('opening balances, capital, bank changes and released FX gains reconcile to one rial',()=>{
 const usd={currency:'USD'},p=project([bank,e('b','buy',100000,{account,...usd,quantity:5000},5),
  e('m','rate',120000,usd,3),e('s','sell',130000,{account,...usd,quantity:2000,fee:50},1),
  e('z','newAccount',900,{name:'سرمایه',role:'investment'}),e('v','investMark',1000,{account:'z'}),
  e('u','transfer',30.1,{account,to:'z',fee:5}),e('i','income',100.2,{account})]);
 const r=p(today-1,today,'home',scope);
 a.equal(r.v.gain,599950);a.equal(r.v.fx,-400000);a.equal(r.unrealized,600000);
 a.equal(r.v.saved,95.2);a.equal(r.v.investment,100);a.equal(r.v.opening,900);
 a.equal(r.v.other,0);a.equal(r.v.delta,200145.2);a.equal(r.net,11201045.3);
 a.equal(r.change,r.v.delta);a.equal(B.cashAdd(r.change,r.parts.opening),r.v.net);a.equal(r.prev.net,1000000);
 a.equal(p(today-6,today-4,'home',scope).net,10000000.1);
 a.equal(p(today-9,today-5,'home',scope).s.rates.USD,0);
 a.equal(p(today-9,today,'exchange',scope).net,3600000);
});
test('rent, SMS matching, profit share and loan interest counted once, no deposit income',()=>{
 const property='p',events=[bank,e('p','newPlace',600000,{name:'ملک',type:'res',owner:{partner:'شریک',share:60,total:1000000}},8),
  e('d','deposit',5000,{account,property},7),e('r','rent',2000,{account,property},5),
  {id:'link',kind:'smsLink',account,flow:2000,target:'r',receipt:'b'.repeat(64),at:now-4*day},
  e('x','repair',500,{property,account,shareMode:'ratio'},3),e('rr','refund',5000,{property,account},2),
  e('l','loan',5500,{term:2,principal:10000,account,credit:true,name:'وام',start:B.localDay(now)},1),
  e('pay','payment',5500,{loan:'l',part:5000,account}),e('m','mark',1100000,{property})];
 const raw=JSON.stringify(events),p=project(events);
 const v=p(today-7,today,'home',scope).v;
 a.deepEqual([v.income,v.expense,v.saved,v.other,v.property,v.net],[1200,800,400,0,60000,60400]);
 const prop=p(today-7,today,'property',scope);
 a.deepEqual([prop.v.rent,prop.v.repair,prop.t.principal,prop.t.deposits,prop.t.partners,prop.t.receivables],[1200,300,5000,0,800,200]);
 a.equal(p(today-7,today-5,'property',scope).net,594200);
 for(let i=9;i>=0;i--){
  const r=k=>p(today-9,today-i,k,scope);
  const total=['exchange','property','finance'].reduce((v,k)=>B.cashAdd(v,r(k).net),0);
  a.equal(total,r('home').net);
  for(const k of ['home','property','finance','exchange'])a.equal(r(k).line.at(-1).value,r(k).net);
 }
 a.equal(JSON.stringify(events),raw);
});
test('reversal and replacement change the original day, unknown loans suppress comparisons',()=>{
 const p=project([bank,e('x','expense',55,{account},4),{id:'undo',kind:'reverse',target:'x',at:now},
 e('y','expense',11.1,{account,effective:now-day*4,replaces:'x'}),
 e('l','loan',8000,{name:'وام',term:2,start:B.localDay(now)})]);
 const before=p(today-5,today-3,'home',scope);
 a.equal(before.v.expense,11.1);a.equal(before.net,9999989);
 a.equal(p(today-13,today-10,'home',scope).line.length,0);
 const r=p(today-5,today,'home',scope);a.ok(r.uncertain);a.equal(r.percent,null);
 a.equal(before.change,-11.1);
});
test('conversion compares exact Tehran days and marks an interpolated interval after rejecting duplicate prices',()=>{
 const meta={count:6,source:'TGJU',unit:'toman',currency:'IRT',symbol:'USD_IRR_FREE',interval:'1d'};
 const data=[6,5,4,4,3,1].map(i=>{
  const t=new Date(now-i*day).toISOString(),{y,m,d}=B.localDay(Date.parse(t));
  return {t,date_jalali:[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('/'),low:100000,high:200000,close:i===6?100000:200000,quality:i===3?['out_of_order']:[]};
 });
 const values=S.archive('USD',{meta,data},today);
 a.deepEqual(Object.keys(values).map(Number),[today-6,today-5,today-1]);
 a.throws(()=>S.archive('USD',{meta:{...meta,unit:'rial'},data},today));
 a.throws(()=>S.archive('GOLD18',{meta,data},today));
 const idx=buildUSD([bank]);
 function buildUSD(events){
  const ix=W.build(B.read(events,true),true);
  return (a,b)=>W.summarize(ix.range(a,b,'home','usd',{usd:{values}},false,today+1));
 }
 const r=idx(today-5,today-1);
 a.equal(r.percent,-50);a.equal(r.series[today-4].usd.kind,"estimate");a.equal(r.b.net,10000000.1/200000);
 a.equal(idx(today-5,today).change,null);
 a.equal(idx(today-1,today-1).change,0);
 a.equal(idx(today-5,today-5).percent,-50);
});
test('combined three-source migration matches daily snapshot and component totals',()=>{
 const {s,fx,property}=T.files('clean');
 s.schemaVersion=2;s.cats={income:[],expense:[]};property.state.schemaVersion=1;
 const result=M.review([s,fx,property].map(I.normalize),now);
 a.deepEqual(result.issues,[]);
 const book=B.read(result.plan.events,true),p=project(result.plan.events);
 for(const d of new Set(book.rows.map(x=>B.dayNumber(x.at)))){
  const r=k=>p(d,d,k,scope),t=r('home').t;
  a.equal(t.net,book.rows.findLast(x=>B.dayNumber(x.at)===d).net);
  a.equal(['finance','property','exchange'].reduce((n,k)=>B.cashAdd(n,r(k).net),0),r('home').net);
 }
});
