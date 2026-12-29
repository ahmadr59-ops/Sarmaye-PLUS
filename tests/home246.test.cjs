'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const B=require('../book.js'),F=require('../finance.js');
const tir=1405*12+3,now={y:1405,m:4,d:30};
test('24.6 accepts exact rial inputs and degrades safely on an unrepresentable forecast',()=>{
 const s=B.initial(true);
 const bills=[0.1,0.2].map((amount,i)=>({id:String(i),day:31,amount,direction:'expense'}));
 s.recurring=Object.fromEntries(bills.map(r=>[r.id,r]));
 const week=F.previewLiquidity({state:s},{},now).rows[2];
 assert.equal(week.dueSum,0.3);assert.equal(week.cashLessDues,-0.3);
 for(const r of bills)r.amount=Number.MAX_SAFE_INTEGER;
 assert.equal(F.previewLiquidity({state:s},{},now),null);
});
const bill={id:'fee',direction:'expense',day:2,amount:5000000,name:'شهریه'};
test('24.6 Jalali gaps match actual Tehran days including Esfand and Nowruz',()=>{
 for(let year=2024;year<=2027;year++){
  const start=Date.UTC(year,2,14,9);
  for(const n of [1,6,7,8,30,366]){
   const a=B.localDay(start),b=B.localDay(start+86400000*n);
   assert.equal(F.dayGap(a,b),n);assert.equal(F.dayGap(b,a),-n);
  }
 }
});
test('24.6 forecast rolls past a completed month, never credits projected income or investments',()=>{
 const s=B.initial(true);
 s.accounts={A:'بانک',B:'صندوق'};s.cash={A:12000000,B:500000000};s.investments={B:true};
 s.recurring={fee:bill,income:{...bill,id:'income',amount:20000000,direction:'income'},
  paused:{...bill,id:'paused',active:false},later:{...bill,id:'later',day:8}};
 s.recurringDone={fee:{[tir]:'paid'},income:{[tir]:'skipped'},later:{[tir]:'skipped'}};
 s.loans={loan:{name:'قسط',principal:8000000,schedule:[{date:{...now,d:31},amount:8500000,paid:500000}]}};
 const snapshot=structuredClone(s);
 for(const d of [now,{...now,d:31},{y:1405,m:5,d:1}]){
  const plan=F.computeLiquidityPlan({state:s},{},d),week=plan.rows.find(r=>r.days===7);
  assert.equal(week.cash,12000000);assert.equal(week.dueSum,d.m===5?18000000:13000000);
  assert.equal(week.cashLessDues,d.m===5?-6000000:-1000000);
  assert.equal(plan.rows[3].dueSum,18000000);
 }
 assert.deepEqual(s,snapshot);
});
test('24.6 day seven inclusive, future skipped rule omitted, overdue retained',()=>{
 const s={recurring:{fee:bill,edge:{...bill,id:'edge',day:6},late:{...bill,id:'late',day:7}},
  recurringDone:{fee:{[tir+1]:'skipped'},edge:{[tir]:'paid'},late:{[tir]:'paid'}}};
 assert.deepEqual(F.recurringWindow(s,now,7).map(x=>[x.rule.id,x.gap,x.future]),[['fee',-28,false],['edge',7,true]]);
});
test('24.6 month-end clamp in common and leap years and 30-day window spanning three months',()=>{
 for(const y of [1403,1404]){
  const n=B.days(y,12),rows=F.recurringWindow({recurring:{fee:{...bill,day:31}}},{y,m:12,d:n-1},7);
  assert.equal(rows[0].date.d,n);assert.equal(rows[0].gap,1);
 }
 const rows=F.recurringWindow({recurring:{fee:{...bill,day:1}}},{y:1404,m:11,d:30},30);
 assert.deepEqual(rows.map(x=>x.gap),[-29,1,30]);
});
