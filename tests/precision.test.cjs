'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const T=require('../trial'),B=require('../book'),I=require('../intake'),M=require('../migration'),P=require('../protection'),{journalStore}=require('../storage');
const when=Date.UTC(2026,11,20,12);
function fixture(){
 const {s,fx,property}=T.files('clean');
 s.schemaVersion=2;s.cats={income:[],expense:[]};property.state.schemaVersion=1;
 return [fx,property,s].map(I.normalize);
}
const load=files=>M.inspect(files,when);
test('3 files in the reported order, preserving one-rial bank amounts through a protected backup',async()=>{
 const f=fixture(),s=f[2].state;
 s.tx[0].a=10000000.1;s.tx[1].a=500000.3;s.tx[2].a=s.tx[3].a=4000000.7;
 const original=JSON.stringify(f),r=load(f);
 a.deepEqual(r.issues,[]);a.equal(r.report.finance[0].rialCount,4);
 a.equal(r.plan.net,2547499999.8);
 a.deepEqual(r.report.finance[0].balances.map(x=>[x.before,x.after]),[[192099999.1,192099999.1],[4000000.7,4000000.7],[1400000,1400000]]);
 a.equal(r.plan.covered,s.tx.length);a.equal(JSON.stringify(f),original);
 const file=await P.exportFile('fixture key for test',r.plan.events,true);
 const copy=await P.importFile('fixture key for test',file);
 const book=journalStore({},null,B).validate(copy.events,true);
 a.equal(book.summary.net,r.plan.net);a.equal(book.state.cash.a_bank,192099999.1);
 a.equal(book.rows.find(x=>x.id==='b_in').diff.net,10000000.1);
});
test('798 entries, including tiny amounts, net and balances checked against integer rial sum',()=>{
 const f=fixture(),s=f[2].state;const base=load(f).plan.net;let rials=BigInt(base)*10n;
 while(s.tx.length<798){
   const i=s.tx.length;
   s.tx.push({id:'r'+i,accId:'bank',tp:'expense',a:i/10,day:2,m:8,y:1405,nature:'operating'});
   rials-=BigInt(i);
 }
 const r=load(f);a.deepEqual(r.issues,[]);a.equal(r.plan.covered,798);
 a.equal(r.plan.net,Number(rials)/10);a.ok(r.plan.checks.every(x=>x.ok));
});
test('negative, invalid direction and sub-rial values show safe row numbers, no misleading totals',()=>{
 const f=fixture(),t=f[2].state.tx;t[0].a=-2;t[1].tp='secret';t[2].a=1.01;
 a.throws(()=>load(f),e=>{const m=I.safeMsg(e);return m.includes('ردیف ۱')&&m.includes('ردیف ۲')&&m.includes('ردیف ۳')&&!m.includes('secret')});
 for(const a0 of [null,undefined,'100',NaN,Infinity,0.00001,0.30000000000000004,Number.MAX_SAFE_INTEGER+1]){
   const rows=fixture();rows[2].state.tx[0].a=a0;a.throws(()=>load(rows),/ردیف ۱/);
 }
});
test('one-rial difference on transfer and two backup comparison cannot silently pass',()=>{
 const f=fixture();f[2].state.tx[2].a+=.1;
 a.equal(load(f).plan,undefined);a.equal(load(f).report.finance[0].covered,false);
 const pair=fixture(),next=structuredClone(pair[2]);next.state.tx[0].a+=.1;
 const d=load([...pair,next]);a.equal(d.plan,undefined);a.equal(d.report.comparison.rows.length,1);
});
test('exact arithmetic for balances, history, reversals, overdraft and out-of-range values',()=>{
 const events=[{id:'a',kind:'newAccount',at:1,name:'test',amount:.3},{id:'tx',kind:'expense',account:'a',amount:.1,at:2},{id:'end',kind:'expense',account:'a',amount:.2,at:3}];
 const r=B.read(events,true);a.equal(r.summary.cash,0);a.equal(r.state.expense,.3);a.equal(B.performance(r.rows,100,7).change,-.3);
 a.equal(B.read([...events,{id:'void',at:4,kind:'reverse',target:'end'}],true).summary.net,.2);
 a.throws(()=>B.read([...events,{...events[1],id:'extra',at:4}],true));
 a.throws(()=>B.cashAdd(Number.MAX_SAFE_INTEGER,.1));
 a.throws(()=>B.cashAdd(Number.MAX_SAFE_INTEGER,1));
 a.throws(()=>B.read([{kind:'rate',amount:1.1,currency:'USD',at:1,id:'fx'}],true));
});

test('row 33 of 798: preview based on the nearest rial preserves the source and all references',()=>{
 const f=fixture(),s=f[2].state;
 while(s.tx.length<798){
  const i=s.tx.length+1;
  s.tx.push({id:'item'+i,tp:'expense',accId:'bank',a:100+i,day:1,y:1405,m:8,nature:'operating'});
 }
 const net=load(f).plan.net;
 s.tx[32].a=133.00000000000003;
 const raw=JSON.stringify(f);
 a.throws(()=>load(f),/ردیف ۳۳/);
 const d=M.review([f[0],f[2],f[1]],when);
 a.deepEqual(d.issues,[]);a.deepEqual(d.adjustments,[{row:33,id:'item33',before:s.tx[32].a,after:133}]);
 a.equal(d.plan.net,net);a.equal(d.plan.covered,798);a.equal(JSON.stringify(f),raw);
 a.ok(d.plan.checks.every(x=>x.ok));
 a.deepEqual([...d.plan.origins.values()].flat().sort(),s.tx.map(t=>t.id).sort());
});
test('decimal boundary and invalid input are not confused with numeric noise',()=>{
 for(const [v,expected] of [[1.0499999999999998,1],[1.05,1.1],[1.0500000000000003,1.1],[0.1+0.2,.3],[10000000.01,10000000],[.05,.1],[1.99,2]])a.equal(B.rialProposal(v),expected);
 for(const v of [.049,.000001,-1.23,NaN,Infinity,2**49+.25,null,'1.09']){
  const f=fixture();f[2].state.tx[0].a=v;a.equal(B.rialProposal(v),null);a.throws(()=>M.review(f,when));
 }
 const f=fixture();f[2].state.tx[0].a=10.2;a.equal(M.review(f,when).adjustments,undefined);
 f[2].state.tx[0].a=1.22;f[2].state.tx[0].tp='x';a.throws(()=>M.review(f,when));
});
test('a proposal cannot silence conflicting snapshots, a missing transfer leg or an FX mismatch',()=>{
 const f=fixture(),t=f[2].state.tx;
 t[0].a+=.01;const copy=structuredClone(f[2]);copy.state.tx[0].a+=.01;
 a.throws(()=>M.review([...f,copy],when),/ردیف/);
 t[3].a+=1;a.equal(M.review(f,when).plan,undefined);t[3].a-=1;
 t[4].a+=2;t[5].a+=2;a.equal(M.review(f,when).plan,undefined);
});
test('original and reviewed amounts survive protected backup and restore; wrong references fail',async()=>{
 const f=fixture();f[2].state.tx[0].a=10000000.12;
 const {plan,omitted,adjustments}=M.review(f,when);
 const transfer={version:1,id:crypto.randomUUID(),sample:false,at:when,net:plan.net,count:plan.events.length,covered:plan.covered,origins:[...plan.origins],omitted,adjustments};
 const file=await P.exportFile('test only pass',plan.events,true,transfer);
 const {events,transfer:back}=await P.importFile('test only pass',file);
 const vault=journalStore({},P,B),parse=t=>vault.parse(JSON.stringify({events,transfer:t}),vault.plusKey(false));
 a.deepEqual(parse(back).transfer.adjustments,adjustments);
 for(const bad of [{id:'missing'},{row:0},{before:100.01},{after:1},{before:null}])a.throws(()=>parse({...back,adjustments:[{...adjustments[0],...bad}]}));
});
