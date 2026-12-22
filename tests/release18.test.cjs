'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const B=require('../book'),M=require('../migration'),I=require('../intake'),T=require('../trial'),S=require('../messages');
const at=Date.UTC(2026,11,21,10),prior=at-70*86400000,day=at-5*86400000;
const e=(id,kind,amount,extra={})=>({at,id,kind,amount,...extra});
const property='p',account='b',lease='l',start={y:1405,m:9,d:1};
const bank=e(account,'newAccount',50000000,{name:'بانک',at:prior});
const place=e(property,'newPlace',600000000,{at:prior,type:'res',name:'واحد',owner:{total:1000000000,share:60,partner:'همکار'}});
const contract=e(lease,'lease',10000000,{property,start,term:3,deposit:0,tenant:'نمونه'});
const rent=e('r','rent',10000000,{property,account,lease});
const read=(...rows)=>B.read([bank,place,contract,...rows],true);
function source(){
 const {s,fx,property}=T.files('clean');s.schemaVersion=2;s.cats={income:[],expense:[]};property.state.schemaVersion=1;
 return [s,fx,property].map(I.normalize);
}
test('property representative excluded once without deleting account history',()=>{
 const files=source(),s=files[0].state;
 const baseline=M.review(files,at).plan.net;
 s.accounts.push({id:'home',bank:'املاک',kind:'invest',initBalance:900000000});
 s.wealth={positions:[{id:'home',code:'PROPERTY'}]};
 const r=M.review(files,at);a.deepEqual(r.issues,[]);a.equal(r.plan.net,baseline);
 a.equal(r.plan.events.find(x=>x.id==='a_home').amount,900000000);
 a.ok(r.plan.checks.every(x=>x.ok));
 s.wealth.positions.push({id:'fx',code:'PROPERTY'});a.ok(!M.review(files,at).plan);
});
test('shared outlay, recovery and original bank link',()=>{
 const repair=e('c','repair',10000000,{property,account,shareMode:'ratio'});
 let b=read(repair);a.equal(b.summary.cash,40000000);a.equal(b.state.expense,6000000);a.equal(b.summary.receivables,4000000);
 const pay=e('pay','recoverCost',4000000,{property,account});
 b=read(repair,pay);a.equal(b.summary.net,644000000);a.equal(b.state.income,0);a.throws(()=>read(repair,pay,{...pay,id:'twice'}));
 a.equal(read({...repair,shareMode:'custom',mine:3500000}).summary.receivables,6500000);
 a.equal(read({...repair,shareMode:undefined}).state.expense,10000000);
 const f=source();f[0].state.tx[1].home={pid:'apt',kind:'op',mode:'ratio'};
 const r=M.review(f,at);a.deepEqual(r.issues,[]);a.equal(r.plan.events.find(x=>x.kind==='repair').property,'p_apt');
});
test('backdated rent and loan payment after actual start; no fictional bank disbursement',()=>{
 a.equal(read({...rent,effective:day}).state.leases.p.paid,10000000);
 const l=e('ln','loan',5000000,{name:'وام',principal:10000000,start,term:2});
 const p=e('pay','payment',5000000,{loan:'ln',account,effective:day});
 a.equal(read(l,p).summary.principal,5000000);
 a.throws(()=>read({...l,credit:true,account},p));
 a.throws(()=>read({...rent,effective:prior+1}));
});
test('cheque can clear against an existing receipt without paying another month',()=>{
 const q=e('q','cheque',rent.amount,{property,lease,purpose:'rent',status:'pending',due:at});
 const x=e('x','chequeLink',rent.amount,{property,cheque:'q',target:'r'});
 let b=read(rent,q,x);a.equal(b.state.leases.p.paid,10000000);a.equal(b.state.cheques.q.status,'cleared');
 a.equal(b.summary.cash,60000000);a.throws(()=>read(rent,q,x,{...x,id:'again'}));
 a.throws(()=>read(rent,q,{...x,amount:1}));
});
test('different shortcut deliveries remain reviewable and a file replay stays stable',async()=>{
 const get=(sender,received)=>S.analyze({sender,received,body:'واریز ۱۰۰۰ ریال'},B.localDay);
 const x=await get('test',at),y=await get('test',day);
 a.notEqual(x.delivery,y.delivery);a.equal(x.delivery,(await get('test',at)).delivery);
 a.notEqual(x.delivery,(await get('other',at)).delivery);
});
test('converting linked income preserves one movement and one receipt across replay',()=>{
 const receipt='e'.repeat(64),income=e('ordinary','income',rent.amount,{account});
 const link=e('linked','smsLink',undefined,{target:income.id,account,receipt,flow:rent.amount});
 const reverse=target=>e('void_'+target,'reverse',undefined,{target});
 const events=[income,link,reverse(link.id),reverse(income.id)];
 const corrected={...rent,receipt,reclassified:true,replaces:income.id};
 const b=read(...events,corrected);
 a.equal(b.receipts.get(receipt),'r');a.equal(b.summary.cash,60000000);a.equal(b.state.leases.p.paid,10000000);
 a.equal(b.state.income,6000000);a.equal(b.summary.partners,4000000);
 a.throws(()=>read(...events,{...corrected,amount:1}));
 a.throws(()=>read(...events,{...corrected,account:'other'}));
});
test('old investment only excluded with a reversible and matched decision',()=>{
 const i=e('investment','newAccount',12345,{name:'نماینده',role:'investment'});
 const exclude=e('match','propertyMirror',i.amount,{account:i.id});
 a.equal(read(i).summary.net-read(i,exclude).summary.net,12345);
 a.equal(read(i,exclude,e('undo','reverse',undefined,{target:'match'})).summary.net,read(i).summary.net);
 a.throws(()=>read(i,{...exclude,amount:2}));
 a.throws(()=>read(i,exclude,e('err','transfer',500,{account,to:i.id})));
});
