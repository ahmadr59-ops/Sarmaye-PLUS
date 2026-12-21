'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const B=require('../book'),T=require('../trial'),M=require('../migration'),I=require('../intake');
const when=T.dateOf({y:1405,m:8,d:29});
function source(scenario='clean'){
 const {s,fx,property}=T.files(scenario);
 s.schemaVersion=2;s.cats={income:[],expense:[]};property.state.schemaVersion=1;
 return [s,fx,property].map(I.normalize);
}
function consecutive(){
 const files=source(),[s,,p]=files.map(x=>x.state),first=p.contracts[0],date={y:1405,m:8,d:6};
 first.status='ended';first.endIdx=1405*12+8;
 first.moves.push({...first.moves[0],date,id:'out',bankId:'return',dir:'out'});
 p.tenants.push({id:'b',name:'دوم'});
 p.contracts.unshift({id:'next',propertyId:'apt',tenantId:'b',periods:[{sy:1405,sm:8,sd:6,rent:10,dur:6}],deposit:50,status:'active',moves:[{id:'d',bankId:'new',amount:50,date,dir:'in',holder:'me'}]});
 const dep=s.tx.find(t=>t.id==='dep');
 s.tx.push({...dep,id:'refund',day:6,tp:'expense',home:{...dep.home,id:'return'}},{...dep,id:'nextDeposit',day:6,a:50,home:{...dep.home,id:'new'}});
 return files;
}
function read(files){
 const result=M.review(files,when);
 a.deepEqual(result.issues,[]);
 return B.read(result.plan.events,true);
}
test('unsorted contracts with same-day refund, final rent and next deposit preserve unique bank legs',()=>{
 const files=consecutive(),original=JSON.stringify(files);
 const {state,summary,rows}=read(files);
 a.equal(state.closed.c_c1.paid,8000000);
 a.equal(state.closed.c_c1.schedule.length,1);
 a.equal(state.leases.p_apt.tenant,'دوم');a.equal(state.leases.p_apt.paid,0);
 a.equal(summary.deposits,50);a.equal(summary.cash,46100050);
 a.equal(rows.findIndex(x=>x.kind==='closeLease')+1,rows.findIndex(x=>x.id==='c_next'));
 a.equal(JSON.stringify(files),original);
});
test('unsettled previous rents, deposits, open cheques or overlapping tenants cannot roll over',()=>{
 for(const change of [
  (p,s)=>{p.payments[0].amount--;s.tx.find(t=>t.id==='rent').a--},
  (p,s)=>{p.contracts[1].moves.pop();s.tx=s.tx.filter(t=>t.id!=='refund')},
  p=>{p.cheques=[{id:'ch',contractId:'c1',kind:'guarantee',status:'held',amount:123,due:p.payments[0].date}]},
  p=>p.contracts[0].periods[0].sd--,
  p=>p.contracts[1].endIdx++
 ]){
  const files=consecutive();change(files[2].state,files[0].state);
  a.equal(M.review(files,when).plan,undefined);
 }
});
test('rent cheque registered before renewal clears once after renewal and remains tied to that contract',()=>{
 const files=source('renewed'),p=files[2].state,r=p.payments[0];
 p.cheques=[{id:'check',contractId:r.contractId,due:r.date,statusDate:r.date,amount:r.amount,status:'cleared',kind:'rent',paymentId:r.id}];r.chequeId='check';
 const v=read(files);
 a.equal(v.state.rent.p_apt,14000000);a.equal(v.state.cheques.ch_check.status,'cleared');
 a.equal(v.state.leases.p_apt.periods.length,2);
 const events=M.review(files,when).plan.events;
 a.throws(()=>B.read([...events,{...events.find(e=>e.cheque),id:'twice',at:when,dueIndex:2}],true),/وصول چک/);
});
function standalone(){
 const f=source()[2],p=f.state,owner={myShare:60,partner:'شریک',collector:'me'};
 Object.assign(p.properties[0],owner);p.contracts[0].moves=[];
 const r=p.payments[0];r.ownership=owner;delete r.bankId;
 p.settlements=[{id:'paid',partner:owner.partner,amount:1200000,date:r.date,dir:'out',year:r.date.y}];
 return f;
}
test('unlinked partner payout only reduces the confirmed debt for that property and year',()=>{
 const f=standalone(),{state,summary,rows}=read([f]);
 a.equal(summary.cash,0);a.equal(state.income,4800000);a.equal(state.expense,0);
 a.equal(summary.partners,2000000);a.equal(summary.net,1498000000);
 a.equal(rows.at(-1).diff.flow,0);a.equal(rows.at(-1).settlementYear,1405);
});
test('partner payout blocks ambiguous properties, cross-year netting, overpayment, duplicates and bank uncertainty',()=>{
 for(const patch of [{year:1404},{amount:3200001},{dir:'in'},{bankId:'x'},{date:{y:1405,m:8,d:5}},{partner:'نامعلوم'}]){
  const f=standalone();Object.assign(f.state.settlements[0],patch);
  a.equal(M.review([f],when).plan,undefined);
 }
 const f=standalone(),p=f.state;p.settlements.push({...p.settlements[0]});
 a.equal(M.review([f],when).plan,undefined);p.settlements.pop();
 p.properties.push({...p.properties[0],name:'دیگر',id:'other'});
 p.contracts.push({...p.contracts[0],id:'sec',propertyId:'other'});
 p.payments.push({...p.payments[0],id:'secPay',contractId:'sec'});
 a.match(M.review([f],when).issues.join(),/یکتا/);
 const files=source('advanced');files[2].state.settlements=[{...p.settlements[0],partner:files[2].state.properties[0].partner}];
 a.match(M.review(files,when).issues.join(),/بانکی/);
});
