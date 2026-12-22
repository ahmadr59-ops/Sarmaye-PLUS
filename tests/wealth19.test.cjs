'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const B=require('../book'),S=require('../score'),W=require('../wealth');
const d=B.dayNumber(Date.UTC(2026,11,22,10));
const row=(id,kind,amount,ago,other={})=>({id,kind,amount,at:S.at(d-ago),...other});
const build=events=>W.build(B.read(events,true),true,r=>['newPlace','mark','rent','deposit','refund','repair'].includes(r.kind)?'property':['buy','sell','rate','fxStart'].includes(r.kind)?'exchange':'finance');
const account='a',currency='USD';
const bank=row(account,'newAccount',250000000.1,8,{name:'بانک'});
const fx=row('f','fxStart',100000000,2,{quantity:100000,currency});
const price=(...vs)=>({values:Object.fromEntries(vs.map((v,i)=>[d+i+1-vs.length,v]).filter(([,v])=>v))});
const score=(events,start,unit='irt',prices={},interpolate=false,end=d)=>W.summarize(build(events).range(start,end,'home',unit,prices,interpolate,d));
test('one thousand dollars stays one thousand dollars after a 25 percent repricing',()=>{
 const usd=price(100000,100000,125000);
 const r=score([fx],d-2,'usd',{usd});
 a.equal(r.a.net,0);a.equal(r.b.net,1000);a.equal(r.parts.opening,1000);a.equal(r.change,0);
 a.equal(r.parts.fx,200);a.equal(r.parts.translation,-200);
 const z=score([fx],d,'usd',{usd});a.equal(z.percent,0);a.equal(z.twr,0);
 const gold=score([fx],d,'gold',{usd,gold:price(20000000,25000000)});
 a.equal(gold.b.net,5);a.equal(gold.change,0);
 a.equal(score([fx],d,'gold',{gold:price(2e7,2e7)}).change,null);
});
test('a new opening is not income or an earned increase, and transfers are neutral',()=>{
 const events=[bank,row('b','newAccount',300000,1,{name:'قبلی'}),row('c','transfer',10.1,0,{account,to:'b'}),row('i','income',11.2,0,{account})];
 const r=score(events,d-1);
 a.equal(r.change,11.2);a.equal(r.income,11.2);a.equal(r.b.net,250300011.3);
 a.equal(r.parts.opening,300000);a.equal(r.parts.other,0);
 a.equal(B.performance(B.read(events,true).rows,S.at(d),2).change,r.change);
});
test('imported property appraisals apply only from their dates, optional curve never changes the book',()=>{
 const place=row('p','newPlace',2500000000,8,{name:'ملک',type:'res',purchase:{at:S.at(d-6),value:2e9,fees:0},prices:[{at:S.at(d-2),value:2.5e9}]});
 const events=[place],raw=JSON.stringify(events);
 const r=score(events,d-8),est=score(events,d-8,'irt',{},true);
 a.equal(r.series[d-7].values.home,0);a.equal(r.series[d-4].net,2e9);a.equal(r.b.net,2.5e9);
 a.equal(r.parts.home,5e8);a.equal(r.parts.opening,2e9);a.equal(r.change,5e8);
 a.equal(est.series[d-4].net,Math.round(2e9*Math.sqrt(1.25)));a.ok(est.series[d-4].implied);
 a.equal(est.b.net,r.b.net);a.equal(est.parts.other,0);
 a.equal(JSON.stringify(events),raw);
 const h=B.read(events,true);
 for(let i=1;i<=9;i++)a.equal(B.performance(h.rows,S.at(d),i).change,score(events,d+1-i).change);
});
test('partial ownership, unknown early price, subsequent marks and reversal',()=>{
 const place=row('p','newPlace',1000000000,7,{name:'واحد',type:'res',owner:{partner:'شریک',share:40,total:2.5e9},prices:[{at:S.at(d-5),value:2.5e9}]});
 const m=row('m','mark',3e9,1,{property:'p'});
 const r=score([place,m],d-7);
 a.equal(r.series[d-6].net,0);a.ok(r.series[d-6].missing);a.equal(r.b.net,1.2e9);
 a.equal(r.change,2e8);a.equal(r.parts.opening,1e9);
 a.equal(score([place,m,row('x','reverse',0,0,{target:'m'})],d-7).b.net,1e9);
});
test('up to three bounded gaps, no bridge over a jump, no extrapolation or conflict fallback',()=>{
 const p=price(100000,null,null,null,105000);
 for(let i=1;i<=3;i++)a.equal(W.quote(p,d-i,d).kind,'estimate');
 a.equal(W.quote(price(100000,null,105001),d-1,d).kind,'missing');
 a.equal(W.quote(price(100000,null,null,null,null,102000),d-2,d).kind,'missing');
 a.equal(W.quote(price(100000,null,null,null),d,d).kind,'last');
 a.equal(W.quote(price(100000,null,null,null,null),d,d).kind,'missing');
 a.equal(W.quote({...price(100000,null),conflict:true},d,d).kind,'missing');
 const r=score([bank],d-1,'usd',{usd:price(100000,null,120000)});
 a.equal(r.change,null);a.equal(r.percent,null);a.equal(r.twr,null);a.equal(r.series[d-1].net,null);
});
test('daily linked returns remove new contributions and do not use stale FX at the end',()=>{
 const events=[bank,fx,row('r','rate',100000,2,{currency}),row('b','buy',110000,1,{currency,account,quantity:10000}),row('m','rate',110000,1,{currency})];
 a.equal(score(events,d-1).twr,null);
 const r=score([...events,row('z','rate',121000,0,{currency})],d-1);
 a.ok(Math.abs(r.twr-21)<1e-8);a.equal(r.change,22100000);
 a.equal(r.parts.other,0);
});
