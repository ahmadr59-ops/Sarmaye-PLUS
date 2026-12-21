'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const T=require('../trial'),B=require('../book'),I=require('../intake'),M=require('../migration'),P=require('../protection'),{journalStore}=require('../storage');
const when=T.dateOf({y:1405,m:8,d:29});
const fixture=multi=>require('./partner-fixture.cjs')(multi).map(I.normalize);
const review=(files,choice)=>M.review(files,when,choice?new Map([['p1',choice]]):new Map());
const split={bank:'pay',parts:[{pid:'shop',amount:500000},{pid:'apt',amount:1000000}]};
test('explicit match replaces one withdrawal, reducing debt and cash equally without inflating expenses',()=>{
 const files=fixture(),original=JSON.stringify(files);
 const first=review(files);
 a.equal(first.plan,undefined);a.deepEqual(first.pending.options.map(o=>o.id),['pay']);
 const r=review(files,{bank:'pay'});a.deepEqual(r.issues,[]);
 const {state,summary,rows}=B.read(r.plan.events,true);
 const e=rows.find(x=>x.kind==='payPartner');
 a.deepEqual(r.plan.origins.get(e.id),['pay']);a.equal(r.plan.covered,files[0].state.tx.length);
 a.equal(rows.some(t=>t.id==='b_pay'),false);a.equal(e.diff.flow,-1500000);
 a.equal(e.diff.partner,-1500000);a.equal(e.diff.net,0);a.equal(e.diff.expense,0);
 a.equal(summary.partners,4100000);a.equal(summary.cash,198100000);
 a.equal(JSON.stringify(files),original);
 const other=fixture();other[0].state.tx.pop();other[2].state.settlements=[];
 const before=B.read(review(other).plan.events,true);
 a.equal(summary.net,before.summary.net);a.equal(state.expense,before.state.expense);
 a.equal(state.income,before.state.income);
});
test('equal withdrawals stay separate, cannot match twice and remain selectable by original ID',()=>{
 const files=fixture(),s=files[0].state,p=files[2].state;
 s.tx.push({...s.tx.at(-1),id:'other',dsc:'خرید'});
 a.deepEqual(review(files).pending.options.map(o=>o.id),['pay','other']);
 const r=review(files,{bank:'pay'});
 a.ok(r.plan.events.some(e=>e.id==='b_other'&&e.kind==='expense'));
 p.settlements.push({...p.settlements[0],id:'p2'});
 a.deepEqual(review(files,{bank:'pay'}).pending.options.map(o=>o.id),['other']);
 const choices=new Map([['p1',{bank:'pay'}],['p2',{bank:'pay'}]]);
 a.equal(M.review(files,when,choices).plan,undefined);
 choices.set('p2',{bank:'other'});
 const complete=M.review(files,when,choices);
 a.deepEqual(complete.issues,[]);a.equal(B.read(complete.plan.events,true).summary.partners,2600000);
});
test('a different date, altered amount, rounding, credit or special bank leg cannot count as a partner payout',()=>{
 for(const patch of [{day:7},{a:1500000.1},{a:1500000.01},{tp:'income'},{accId:'fx'},{balanceCorrection:true},{fxRef:'blocked'},{transferId:'invalid'},{nature:'opening'},{loanId:'loan'},{transferFeeFor:'one'}]){
  const files=fixture();Object.assign(files[0].state.tx.at(-1),patch);
  const x=review(files,{bank:'pay'});a.equal(x.plan,undefined,JSON.stringify(patch));
 }
 a.equal(review(fixture(),{bank:'out'}).plan,undefined);
});
test('multi-property amounts must fit each annual balance and the exact payment',()=>{
 const files=fixture(true);
 a.deepEqual(review(files).pending.places.map(p=>p.due).sort(),[2000000,5600000]);
 for(const parts of [[],[{pid:'shop',amount:1}], [split.parts[0],{pid:'shop',amount:1000000}],[{pid:'unknown',amount:1500000}],[{pid:'shop',amount:1500000.1}]]){
  a.equal(review(files,{bank:'pay',parts}).plan,undefined);
 }
 const r=review(files,split);a.deepEqual(r.issues,[]);
 const v=B.read(r.plan.events,true);
 a.equal(v.state.partnerDue.p_shop,1500000);a.equal(v.state.partnerDue.p_apt,4600000);
 a.equal(v.rows.filter(e=>e.kind==='payPartner').length,1);a.equal(v.summary.cash,203100000);
 const pay=r.plan.events.find(e=>e.kind==='payPartner');
 pay.partnerParts[1].amount--;a.throws(()=>B.read(r.plan.events,true));
 const alt=fixture(true);alt[0].state.tx.find(t=>t.id==='pay').a=2500000;
 alt[2].state.settlements[0].amount=2500000;
 a.equal(review(alt,{bank:'pay',parts:[{pid:'shop',amount:2500000}]}).plan,undefined);
});
test('encrypted backup preserves split settlement and origin, rejects missing origin or post-import reversal',async()=>{
 const {plan}=review(fixture(true),split);
 const transfer={version:1,reviewVersion:1,pricingVersion:2,sample:false,id:crypto.randomUUID(),at:when,count:plan.events.length,covered:plan.covered,net:plan.net,origins:[...plan.origins],omitted:[]};
 const pw=crypto.randomUUID(),file=await P.exportFile(pw,plan.events,true,transfer);
 const d=await P.importFile(pw,file),store=journalStore({},null,B);
 const parse=()=>store.parse(JSON.stringify(d),store.plusKey(false));
 a.deepEqual(parse().events,plan.events);
 d.events.push({kind:'reverse',target:'partner_p1',id:'bad',at:when});a.throws(parse);d.events.pop();
 d.transfer.origins=d.transfer.origins.filter(([id])=>id!=='partner_p1');d.transfer.covered--;
 a.throws(parse);
});
