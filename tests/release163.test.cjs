'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const T=require('../trial'),B=require('../book'),I=require('../intake'),M=require('../migration'),P=require('../protection'),{journalStore}=require('../storage');
const when=T.dateOf({y:1405,m:8,d:29});
const fixture=multi=>require('./partner-fixture.cjs')(multi).map(I.normalize);
const review=(files,choice)=>M.review(files,when,choice?new Map([['p1',choice]]):new Map());
const store=journalStore({},null,B);
function splitFiles(incoming=true,multi=false){
 const files=fixture(multi),[s,,p]=files.map(x=>x.state);
 const first=s.tx.find(t=>t.id==='pay');
 if(incoming){
  p.properties[0].collector='partner';
  for(const r of p.payments.filter(x=>x.contractId==='c1')){
   s.tx=s.tx.filter(t=>t.home?.id!==r.bankId);
   delete r.bankId;r.ownership={...r.ownership,collector:'partner'};
  }
  p.settlements[0].dir='in';first.tp='income';
 }
 first.a=1000000;s.tx.push({...first,id:'second',a:500000,accId:'save'});
 return files;
}
const banks=['pay','second'];
test('partner-collected rent remains a receivable until paid, with no second income and no offset of other liabilities',()=>{
 const files=splitFiles(true,true),original=JSON.stringify(files);
 const pending=review(files).pending;
 a.equal(pending.incoming,true);a.deepEqual(pending.partial.map(x=>x.id),banks);
 a.deepEqual(pending.places.map(t=>t.due),[8400000]);
 const result=review(files,{banks});a.deepEqual(result.issues,[]);
 const {rows,summary,state}=store.validate(result.plan.events,true);
 a.equal(summary.receivables,6900000);a.equal(summary.partners,2000000);
 a.equal(summary.debt,summary.principal+summary.deposits+2000000);
 a.equal(state.partnerDue.p_apt,-6900000);
 const rents=rows.filter(e=>e.kind==='rent'&&e.property==='p_apt');
 a.equal(rents.reduce((n,r)=>n+r.diff.income,0),8400000);
 a.ok(rents.every(e=>!e.diff.flow&&e.diff.income===e.diff.net&&e.diff.receivable===e.diff.net));
 const legs=rows.filter(e=>e.kind==='payPartner');
 a.deepEqual(legs.map(e=>e.diff.flow),[1000000,500000]);
 a.ok(legs.every(e=>!e.diff.income&&!e.diff.expense&&!e.diff.net&&e.diff.receivable===-e.diff.flow));
 a.deepEqual(legs.flatMap(e=>result.plan.origins.get(e.id)),banks);
 a.equal(JSON.stringify(files),original);
 const extra={kind:'payPartner',id:'manual',property:'p_apt',account:'a_bank',at:when,amount:6900000,direction:'in'};
 const full=store.validate([...result.plan.events,extra],true);
 a.equal(full.summary.net,summary.net);a.equal(full.summary.receivables,undefined);a.equal(full.summary.partners,2000000);
 for(const patch of [{direction:'out'},{amount:6900001},{property:'p_shop'}])a.throws(()=>store.validate([...result.plan.events,{...extra,...patch}],true));
});
test('two withdrawals covering two properties preserve bank balances and allocation across legs',()=>{
 const files=splitFiles(false,true);
 const r=review(files,{banks,parts:[{pid:'shop',amount:1250000},{pid:'apt',amount:250000}]});
 a.deepEqual(r.issues,[]);
 const {state,summary,rows}=store.validate(r.plan.events,true);
 a.equal(state.partnerDue.p_apt,5350000);a.equal(state.partnerDue.p_shop,750000);
 a.equal(summary.cash,203100000);
 a.deepEqual(rows.filter(e=>e.kind==='payPartner').map(e=>[e.account,e.diff.flow,e.diff.net,e.diff.expense]),
 [['a_bank',-1000000,0,0],['a_save',-500000,0,0]]);
 a.equal(r.plan.covered,files[0].state.tx.length);
});
test('no partial, mismatched, reused, future, rounded, wrong-side or linked bank records',()=>{
 for(const choice of [{banks:[]},{banks:['pay']},{banks:['second','second','second']},{banks,bank:'pay'},{banks:['pay','other']}])a.equal(review(splitFiles(),choice).plan,undefined);
 for(const patch of [{day:7},{a:499999},{a:500000.01},{tp:'expense'},{loanId:'loan'},{balanceCorrection:true}]){
  const files=splitFiles();Object.assign(files[0].state.tx.at(-1),patch);
  a.equal(review(files,{banks}).plan,undefined);
 }
 for(const change of [p=>p.payments[0].bankId='h2',p=>p.payments[0].ownership.collector='me',
  p=>p.settlements[0].dir='out',p=>p.settlements[0].year--,p=>p.settlements[0].amount=8400001]){
  const files=splitFiles();change(files[2].state);a.equal(review(files,{banks}).plan,undefined);
 }
});
function archives(){
 const files=splitFiles(),[s,f,p]=files.map(x=>x.state);
 s.cats.expense=[{id:'food',n:'خوراک'}];s.tx.find(t=>t.id==='out').cat='food';
 s.budgetMonths={'1405_0':{food:300000},'1405_8':{food:800000},'1405_11':{food:1}};
 f.counts=[{id:'c',loc:'safe',cur:'USD',amt:0,expected:1.55,date:p.payments[0].date}];
 p.properties[0].prices=[{date:{y:1405,m:6,d:4},value:1700000000}];
 return files;
}
test('legacy budgets, prior valuation and physical counts do not move money or change stock',()=>{
 const r=review(archives(),{banks});a.deepEqual(r.issues,[]);
 const result=store.validate(r.plan.events,true),original=store.validate(review(splitFiles(),{banks}).plan.events,true);
 a.deepEqual(result.summary,original.summary);a.deepEqual(result.state.stock,original.state.stock);
 a.equal(result.state.expense,original.state.expense);
 a.equal(result.rows.find(e=>e.id==='b_out').category,'خوراک');
 a.equal(result.state.budgets[JSON.stringify([1405*12+8,'خوراک'])],800000);
 a.deepEqual(result.rows.filter(e=>e.kind==='budget').map(e=>e.month),[16860,16868,16871]);
 const count=result.rows.find(e=>e.kind==='fxCount');
 a.deepEqual([count.amount,count.expected,count.diff.net,count.location],[0,155,0,'صندوق']);
 a.deepEqual(result.rows.find(e=>e.kind==='newPlace').prices.map(t=>t.value),[1700000000,2500000000]);
});
test('missing categories, duplicate names, ambiguous counts and invalid prices stop transfer',()=>{
 for(const mutate of [s=>s.cats.expense=[],s=>s.cats.expense.push({id:'b',n:'خوراک'}),s=>s.budgetMonths['1405_12']={},
  (s,f)=>f.counts[0].expected=-1,(s,f)=>f.counts[0].loc='other',(s,f,p)=>p.properties[0].prices[0].value=0]){
  const files=archives();mutate(...files.map(x=>x.state));a.equal(review(files,{banks}).plan,undefined);
 }
});
test('encrypted recovery retains all split links and archives, rejects missing legs or inconsistent totals',async()=>{
 const {plan}=review(archives(),{banks});
 const transfer={version:1,reviewVersion:1,pricingVersion:2,sample:false,id:crypto.randomUUID(),at:when,count:plan.events.length,covered:plan.covered,net:plan.net,origins:[...plan.origins],omitted:[]};
 const pw=crypto.randomUUID(),file=await P.exportFile(pw,plan.events,true,transfer);
 const d=await P.importFile(pw,file),restored=store.parse(JSON.stringify(d),store.plusKey(false));
 a.deepEqual(restored.events,plan.events);a.deepEqual(restored.transfer.origins,transfer.origins);
 a.throws(()=>store.validate(restored.events.filter(e=>e.id!=='pl_2_p1'),true));
 restored.events.find(e=>e.id==='partner_p1').split.total++;a.throws(()=>store.validate(restored.events,true));
});
test('standalone receipt settles only the partner claim, with no fictitious bank account',()=>{
 const p=splitFiles()[2];
 p.state.contracts[0].moves=[];
 const r=review([p]);a.deepEqual(r.issues,[]);
 const {summary,state,rows}=B.read(r.plan.events,true);
 a.equal(state.income,8400000);a.equal(summary.receivables,6900000);a.equal(summary.cash,0);
 a.equal(rows.find(e=>e.kind==='payPartner').diff.flow,0);
});
test('single incoming credit needs explicit confirmation and cannot be reused',()=>{
 const files=splitFiles(),[s,,p]=files.map(x=>x.state);
 s.tx.pop();s.tx.find(t=>t.id==='pay').a=1500000;
 const first=review(files);a.equal(first.plan,undefined);a.equal(first.pending.options[0].id,'pay');
 const ready=review(files,{bank:'pay'});a.deepEqual(ready.issues,[]);
 a.deepEqual(ready.plan.origins.get('partner_p1'),['pay']);
 p.settlements.push({...p.settlements[0],id:'p2'});
 a.equal(review(files,{bank:'pay'}).plan,undefined);
});
