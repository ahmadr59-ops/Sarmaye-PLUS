const at=Date.UTC(2026,6,16,8);
const event=(id,kind,amount,ext)=>({at,id,kind,amount,...ext});
const bank=(id,amount,name)=>event(id,'newAccount',amount,{name});
const entries=[
 bank('A',31000000,'آزمایش الف'),bank('B',2400000,'آزمایش ب'),
 event('t','transfer',1150000,{account:'A',to:'B',fee:9200}),
 event('ln','loan',8000000,{account:'A',principal:70000000,fee:1250000,term:10,name:'وام الف',credit:true,start:{y:1405,m:4,d:25}}),
 event('paid','payment',8000000,{account:'A',loan:'ln',part:7000000,paidBefore:0}),
 event('p','newPlace',36000000,{name:'آزمایش ملک',type:'res'}),
 event('d','deposit',2000000,{property:'p',account:'B'}),
 event('fx','buy',91000,{quantity:200,currency:'USD',fee:180,account:'B'}),
 event('ord','order',94000,{currency:'USD',quantity:2000,side:'buy'}),
 event('pre','settle',850000,{order:'ord',account:'A',currency:'USD',paidBefore:0}),
 event('fee','expense',12.3,{account:'A',note:'کنترل اعشار'}),
 event('inc','income',100.1,{account:'A',note:'ساختگی'})
];
const ledger=JSON.stringify({events:entries,previous:{events:entries.slice(0,-1),at:at+10},beforeRestore:{events:entries.slice(0,2),at:at+5}});
const plus=(sample,n,id)=>JSON.stringify({events:[bank(id,n,'ساختگی '+id)],transfer:{version:1,sample,id:sample?'00000000-0000-4000-8000-000000000001':'00000000-0000-4000-8000-000000000002',count:1,at,origins:[[id,['synthetic'+id]]],covered:1,omitted:[],net:n}});
const books={'studio.practice.2':ledger,'studio.sandbox.1':JSON.stringify({events:[bank('Z',8765,'نمونه')]}),'studio.plus.import.1':plus(false,4242,'imp'),'studio.plus.example.1':plus(true,6161,'ex')};
// Integer rial ledger, independent of application code.
const A=310000000n-11500000n-92000n+700000000n-12500000n-80000000n-8500000n-123n+1001n;
const B=24000000n+11500000n+20000000n-1821800n;
const cash=A+B,principal=700000000n-70000000n,debt=principal+20000000n,fx=1821800n,place=360000000n,pre=8500000n;
const expected=[A,B,cash,principal,debt,place,fx,pre,92000n+12500000n+10000000n+123n,cash+place+fx+pre-debt,720000000n].map(Number);
function summary(b){
 const s=b.state,z=b.summary,l=s.loans.ln;
 return [s.cash.A,s.cash.B,z.cash,l.principal,z.debt,z.property,z.foreign,s.settlements.ord,s.expense,z.net,l.schedule.reduce((sum,x)=>sum+x.amount-x.paid,0)].map(x=>Math.round(x*10));
}
module.exports={entries,books,expected,summary};
