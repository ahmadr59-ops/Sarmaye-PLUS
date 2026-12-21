'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const B=require('../book'),T=require('../trial'),M=require('../migration'),I=require('../intake'),SMS=require('../messages'),P=require('../protection');
const when=Date.UTC(2026,11,20,12);
const e=(id,kind,amount,extra={})=>({id,kind,amount,at:when,...extra});
const bank=e('bank','newAccount',50000000,{name:'بانک'});
const account='bank';
function fixture(){
 const {s,fx,property}=T.files('clean');
 s.schemaVersion=2;s.cats={income:[],expense:[]};property.state.schemaVersion=1;
 return [s,fx,property].map(I.normalize);
}
function trades(){
 const files=fixture(),[s,f]=files.map(x=>x.state);
 f.deals[0].at=1;
 for(const [id,kind,at] of [[2,'buy',3],[3,'sell',2]]){
  const ref='fx'+id,date=f.deals[0].date,amount=2000000,buy=kind==='buy';
  f.deals.push({...f.deals[0],id:'d'+id,kind,at,rate:20000,pays:[{date,id:'p'+id,amount}]});
  f.bridgeDone[ref]=1;
  f.fxLinks[ref]={source:{id:ref,kind:buy?'pay':'recv',a:amount,date,rev:0},deal:'d'+id,payment:'p'+id,amount,date};
  s.tx.push({...s.tx[4],id:'pay'+id,a:amount,transferId:'tr'+id,fxRef:ref,tp:buy?'expense':'income'},
    {...s.tx[5],id:'other'+id,a:amount,transferId:'tr'+id,tp:buy?'income':'expense'});
 }
 return files;
}
test('unsorted same-day sales use the source execution order for one or several locations',()=>{
 for(const multi of [true,false]){
  const files=trades();
  if(multi)files[1].state.settings.locs.push({id:'l2',name:'دوم'});
  const raw=JSON.stringify(files),r=M.review(files,when);
  a.deepEqual(r.issues,[]);
  const {state}=B.read(r.plan.events,true);
  a.equal(state.realized.CNY,600000);a.equal(state.basis.CNY,2000000);a.equal(state.qty.CNY,10000);
  a.ok(r.plan.checks.some(c=>c.ok&&c.before===600000));a.equal(JSON.stringify(files),raw);
 }
});
test('a designated FX mirror without a matching snapshot cannot become a second asset',()=>{
 const f=fixture(),s=f[0].state;
 s.fxAccountId=s.fxSnapshot.account;delete s.fxSnapshot;
 const result=M.review(f,when);
 a.equal(result.plan,undefined);
 a.match(result.issues.join(' '),/حساب واسط ارز/);
});
test('independent source accounting stops invalid FX chronology',()=>{
 const f=trades();f[1].state.deals[2].at=0;
 a.equal(M.review(f,when).plan,undefined);
});
test('unpriced FX uses pooled basis and no fabricated gain, including partial sale and fees',()=>{
 const rows=[bank,e('b','buy',150000,{quantity:10000,currency:'USD',account,fee:50000})];
 a.equal(B.read(rows,true).summary.net,50000000);
 rows.push(e('s','sell',160000,{quantity:4000,currency:'USD',account,fee:20000}));
 const {state,summary}=B.read(rows,true);
 a.equal(state.realized.USD,360000);a.equal(summary.net,50360000);a.equal(state.basis.USD,9030000);
 rows.push(e('r','rate',150000,{currency:'USD'}));
 a.equal(B.read(rows,true).summary.foreign,9000000);
});
test('Tehran morning includes all same-day imports and excludes next day',()=>{
 const now=Date.UTC(2026,11,20,4);
 const {rows}=B.read([bank,e('x','expense',125000,{account}),e('y','expense',15000,{account}),{...e('z','expense',1,{account}),at:when+86400000}],true);
 a.equal(B.performance(rows,now,1).expense,140000);
 a.equal(B.performance(rows,now,30).change,-140000);
 a.equal(B.days(1403,12),30);a.equal(B.days(1404,12),29);
});
test('historical loan credit never inflates installments and new principal is not income',()=>{
 const hist=direction=>({entry:'loan',direction,account});
 const rows=[bank,e('a','bankRecord',10000000,hist('income')),e('b','bankRecord',1000000,hist('expense'))];
 const t=B.reportTotals(B.read(rows,true).rows);
 a.equal(t.installments,1000000);a.equal(t.proceeds,10000000);a.equal(t.income,0);
 const loan=e('ln','loan',5500000,{name:'وام',term:2,principal:10000000,account,credit:true,start:B.localDay(when)});
 const v=B.read([bank,loan,e('p','payment',5500000,{loan:'ln',account,part:5000000})],true);
 a.equal(v.summary.principal,5000000);a.equal(v.state.expense,500000);a.equal(v.summary.net,49500000);
});
test('partner payout, deposit return and next lease preserve history',()=>{
 const property='p',rows=[bank,e('p','newPlace',60000000,{name:'ملک',type:'res',owner:{total:100000000,partner:'شریک',share:60}})];
 const lease=e('l','lease',10000000,{property,tenant:'اول',term:1,deposit:20000000,start:B.localDay(when)});
 rows.push(lease,e('d','deposit',20000000,{account,property}),e('r','rent',10000000,{account,property,lease:'l'}));
 const close=e('end','closeLease',1,{property,lease:'l'});
 a.throws(()=>B.read([...rows,close],true));
 const pay=e('pay','payPartner',4000000,{account,property});
 a.throws(()=>B.read([...rows,{...pay,amount:4000001}],true));
 rows.push(pay,e('return','refund',20000000,{account,property}),close,{...lease,id:'next',tenant:'دوم'});
 const {state,summary}=B.read(rows,true);
 a.equal(state.expense,0);a.equal(state.income,6000000);a.equal(summary.net,116000000);
 a.equal(summary.debt,0);a.equal(state.closed.l.tenant,'اول');a.equal(state.leases.p.tenant,'دوم');
});
test('one rial, fee-bearing transfer, SMS matching and immutable correction',()=>{
 const amount=SMS.convert(SMS.extract('برداشت ۱۰۰۱ ریال'),'ریال');a.equal(amount,100.1);
 const rows=[bank,e('b','newAccount',0,{name:'دوم'}),e('tr','transfer',amount,{account,to:'b',fee:4})];
 const v=B.read(rows,true);a.equal(v.state.cash.b,100.1);a.equal(v.summary.net,49999996);
 a.equal(SMS.candidates(v.rows,'b',amount).length,1);a.equal(SMS.candidates(v.rows,'bank',-104.1).length,1);
 rows.push(e('rev','reverse',1,{target:'tr'}),e('new','transfer',200.2,{account,to:'b',replaces:'tr'}));
 const next=B.read(rows,true);a.equal(next.summary.net,50000000);a.equal(next.state.cash.b,200.2);
});
test('standalone openings, swaps and FX expenses transfer without imaginary bank movements',()=>{
 const fx=fixture()[1],f=fx.state,date=f.deals[0].date;
 f.deals=[];f.fxLinks={};f.bridgeDone={};f.rates=[];
 f.openings=[{cur:'USD',bals:{me:100},cost:15000000,date}];
 f.spends=[{id:'sp',cur:'USD',amt:10,loc:'me',date,at:1}];
 f.swaps=[{id:'sw',fromCur:'USD',toCur:'EUR',fromLoc:'me',toLoc:'me',fromAmt:40,toAmt:35,date,at:2}];
 const r=M.review([fx],when);a.deepEqual(r.issues,[]);
 const v=B.read(r.plan.events,true);a.equal(v.summary.cash,0);a.equal(v.state.expense,1500000);
 a.equal(v.state.basis.EUR,6000000);a.equal(v.summary.net,13500000);
});
test('investment imported without classifying revaluation as income',()=>{
 const files=fixture(),s=files[0].state;
 s.accounts.push({id:'g',name:'طلا',kind:'invest',initBalance:100000});
 s.tx.push({id:'rev',accId:'g',y:1405,m:8,day:4,nature:'revaluation',tp:'income',a:5000});
 const r=M.review(files,when);a.deepEqual(r.issues,[]);
 const v=B.read(r.plan.events,true);a.equal(v.state.cash.a_g,105000);a.equal(v.state.income,18000000);
});
test('archive with old demo-priced historical FX remains readable after correction',async()=>{
 const rows=[e('a','custody',2,{locations:[{id:'x',name:'X'},{id:'y',name:'Y'}]}),e('buy','priorFx',150000,{direction:'buy',currency:'USD',loc:'x',quantity:100})];
 const transfer={version:1,id:crypto.randomUUID(),sample:true,historical:true,at:when,count:2,net:100000,covered:0,omitted:[],origins:[]};
 const vault=require('../storage').journalStore({},P,B),key=vault.plusKey(true);
 const file=await P.exportFile('fake test password',rows,true,transfer);
 const data=await P.importFile('fake test password',file);
 a.equal(B.read(vault.parse(JSON.stringify(data),key).events,true).summary.net,150000);
 data.transfer.net=100001;a.throws(()=>vault.parse(JSON.stringify(data),key));
});
test('cleared rent cheque counted once, unmatched clearance stopped',()=>{
 const files=fixture(),p=files[2].state,r=p.payments[0];
 p.cheques=[{id:'q',contractId:r.contractId,due:r.date,statusDate:r.date,amount:r.amount,status:'cleared',kind:'rent',paymentId:r.id}];r.chequeId='q';
 const result=M.review(files,when);a.deepEqual(result.issues,[]);
 const v=B.read(result.plan.events,true);a.equal(v.state.cheques.ch_q.status,'cleared');a.equal(v.state.rent.p_apt,8000000);
 a.throws(()=>B.read([...result.plan.events,e('double','rent',8000000,{account:'a_bank',property:'p_apt',lease:'c_c1',cheque:'ch_q'})],true));
 p.cheques[0].amount++;a.equal(M.review(files,when).plan,undefined);
});
test('settled standalone lease closes with no fabricated bank balance',()=>{
 const property=fixture()[2],p=property.state,lease=p.contracts[0];
 lease.status='ended';lease.endIdx=1405*12+8;lease.moves=[];lease.deposit=0;
 delete p.payments[0].bankId;
 const r=M.review([property],when);a.deepEqual(r.issues,[]);
 const v=B.read(r.plan.events,true);
 a.equal(v.summary.cash,0);a.equal(v.state.closed.c_c1.paid,8000000);a.equal(v.state.leases.p_apt,undefined);
});
test('public price validation rejects stale, duplicate, flagged or misdenominated prices',()=>{
 const {quotes}=require('../market');
 const date=B.localDay(when),feed={v:2,updatedMs:when,updatedAt:new Date(when).toISOString(),jalali:{...date,m:date.m-1},rates:{USD:{source:'TGJU',stale:false,proxy:false,fetchedMs:when,toman:150000}}};
 const {inspect}=require('../market');
 a.equal(inspect(null,null,when).status,'unavailable');
 a.equal(inspect({},null,when).status,'invalid');
 a.deepEqual(inspect(feed,null,when+86400000),{prices:{},status:'older',at:when});
 a.equal(inspect(feed,null,when).status,'fresh');
 a.equal(quotes(feed,null,when).USD.amount,150000);
 a.deepEqual(quotes(feed,null,when+86400000),{});
 feed.rates.USD.stale=true;a.deepEqual(quotes(feed,null,when),{});
 const row={price:1600000,symbol:'USD_IRR_FREE',currency:'IRR',unit:'unit',unit_size:1,source:'tgju',quality:[],timestamp:new Date(when).toISOString(),stale:false};
 const fallback=(...rows)=>quotes(null,{data:{categories:{all:rows}}},when);
 a.equal(fallback(row).USD.amount,160000);a.deepEqual(fallback(row,row),{});
 a.deepEqual(fallback({...row,currency:'IRT'}),{});
});
