'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const B=require('../book.js'),F=require('../finance.js');
const fs=require('node:fs'),vm=require('node:vm');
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

// Exercise the real home renderer with a fixed Tehran date and plain-text UI helpers.
function home(state,dues=true){
 const context={
  Book:B,Finance:F,icons:{},hidden:false,blank:false,accounts:state.accounts,all:{state,rows:[]},
  localStorage:{getItem:key=>key==='plus.display.244'?JSON.stringify({dues}):null},
  fa:String,money:String,esc:String,stamp:day=>day.d,link:(action,text)=>text,
  I:()=>'',badge:()=>'',art:()=>'',JALALI_MONTHS:'فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند'.split(' '),
  assets250:()=>"",Transactions:{recent:()=>''}
 };
 const view=fs.readFileSync(require.resolve('../home-insights.js'),'utf8').replace('return {card,timeline','return {card:()=>"",timeline');
 return vm.runInNewContext(view+'\nfunction hero(_,plan){return "cash="+plan.cash+" "+HomeInsights.timeline(plan)}\n'+fs.readFileSync(require.resolve('../dashboard.js'),'utf8')+'\noverview()', {...context,Date});
}
const fixed=Date.UTC(2026,6,7,9); // 16 Tir 1405
test('sorting dues preserves one-rial precision around a large payment',t=>{
 t.mock.method(Date,'now',()=>fixed);
 // Sorting by day separates the two fractions. The second case exceeds
 // Number.MAX_SAFE_INTEGER in rials while remaining exact in whole tomans.
 for(const large of [600_000_000_000_000,6_000_000_000_000_000]){
  const expenses=[[17,0.1],[19,0.9],[18,large]];
  const book=B.read([
   {kind:'newAccount',id:'A',name:'بانک',amount:12000000,at:fixed},
   ...expenses.map(([day,amount])=>({kind:'recurring',id:'r'+day,ruleId:'fee'+day,
    name:'شهریه',amount,day,direction:'expense',account:'A',at:fixed}))
  ],true);
  const total=large+1,balance=12000000-total;
  const {dues,week}=F.homeLiquidity(book.state,B.localDay());
  assert.deepEqual(dues.map(d=>d.left),[0.1,large,0.9]);
  assert.deepEqual(week,{dueSum:total,cashLessDues:balance});
  const plan=F.previewLiquidity(book,{},B.localDay());
  assert.deepEqual(plan.rows.map(r=>r.dueSum),[0,0.1,total,total]);
  const tables=JSON.parse(JSON.stringify(F.buildAiTables(book)));
  assert.deepEqual(tables.Liquidity.slice(3).map(r=>[r[0],r[3],r[5]]),
   [[7,total,balance],[30,total,balance]]);
 }
});
test('partner rent stays visible but only direct collections count as expected cash',t=>{
 t.mock.method(Date,'now',()=>fixed);
 const s=B.initial(true);
 for(const [id,monthly] of [['shared',14000000],['direct',3000000]]){
  s.places[id]=id;
  s.leases[id]={start:B.localDay(),term:2,paid:0,monthly};
  s.owners[id]={share:60,partner:'شریک',collector:id==='shared'?'partner':'me'};
 }
 const html=home(s);
 assert.match(html,/دریافت مورد انتظار 3000000 تومان/);
 assert.match(html,/shared.*شریک/);
});
test('days 8–10 remain optional reminders and never inflate weekly receipts or expenses',t=>{
 t.mock.method(Date,'now',()=>fixed);
 const s=B.initial(true);
 s.recurring={week:{...bill,day:23,direction:'income',amount:100},
  later:{...bill,id:'later',day:25,name:'later bill'},
  salary:{...bill,id:'salary',day:26,name:'later income',direction:'income'}};
 const html=home(s);
 assert.match(html,/بعد از این هفته.*later bill.*later income/);
 assert.match(html,/دریافت مورد انتظار 100 تومان/);
 assert.doesNotMatch(html,/پرداخت‌های ۷ روز آینده/);
 assert.doesNotMatch(home(s,false),/later bill|later income/);
});
function largeBook(){
 return B.read([
  {kind:'newAccount',id:'A',name:'بانک',amount:12000000,at:fixed},
  {kind:'recurring',id:'r',ruleId:'fee',name:'شهریه',amount:5_000_000_000_000_000,
   day:15,direction:'expense',account:'A',at:fixed}
 ],true);
}
test('a second occurrence on day 30 cannot hide cash or the valid weekly shortfall',t=>{
 t.mock.method(Date,'now',()=>fixed);
 const s=largeBook().state,html=home(s);
 assert.match(html,/cash=12000000 /);
 assert.match(html,/کسری هفته 4999999988000000/);
 assert.match(html,/پرداخت‌های ۷ روز آینده.*5000000000000000/);
 s.recurring.extra={...s.recurring.fee,id:'extra'};
 const overflow=home(s);
 assert.match(overflow,/cash=12000000 /);
 assert.match(overflow,/خارج است/);
});
test('analysis export keeps unrelated tables and marks unavailable liquidity on overflow',t=>{
 t.mock.method(Date,'now',()=>fixed);
 const book=largeBook();
 for(const scope of ['summary','full']){
  const tables=JSON.parse(JSON.stringify(F.buildAiTables(book,scope)));
  assert.equal(Object.fromEntries(tables.Summary).cash,12000000);
  assert.equal(Object.fromEntries(tables.Meta).liquidity_status,'out_of_range');
  assert.equal(tables.Liquidity.length,1);
  if(scope==='full')assert.equal(tables.Transactions.length,book.rows.length+1);
 }
});
