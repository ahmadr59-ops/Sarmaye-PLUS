'use strict';
// Read-only, Tehran end-of-day projections. A balance belongs to a ledger
// component, while period income/expense belongs to the event's origin.
const Score=(()=>{
 const B=typeof module==='undefined'?Book:require('./book');
 const sum=(...v)=>v.reduce(B.cashAdd,0);
 const at=day=>day*86400000+32400000;
 function performance(rows){
  const v=B.reportTotals(rows);
  let rent=0,repair=0,property=0,investment=0,fx=0;
  for(const {kind:k,diff:d,entry} of rows){
   if(k==='rent'||k==='priorRent')rent=sum(rent,d.income);
   if(k==='repair')repair=sum(repair,d.expense);
   if(k==='mark')property=sum(property,d.net);
   if(k==='investMark'||k==='investDelta'||k==='bankRecord'&&entry==='revaluation')investment=sum(investment,d.net);
   // A sale releases the previously recorded appreciation. Never add
   // realized gains on top of the full change in marked holdings.
   if(['buy','sell','rate','deliver','fxSpend','fxSwap'].includes(k))
    fx=sum(fx,d.net,-d.opening,-d.income,d.expense,-d.gain);
  }
  const saved=sum(v.income,-v.expense),delta=sum(v.net,-v.opening);
  const other=sum(delta,-saved,-v.gain,-fx,-property,-investment);
  return {...v,saved,delta,rent,repair,property,investment,fx,other};
 }
 const symbols={USD:'USD_IRR_FREE',GOLD18:'GOLD_18K_IRR'};
 const price=(code,n)=>Number.isSafeInteger(n)&&(code==='USD'?n>=500&&n<=10000000:n>=10000&&n<=500000000);
 function archive(code,file,today){
  const m=file?.meta,a=file?.data;
  if(!Object.hasOwn(symbols,code)||!Array.isArray(a)||!a.length||a.length>12000||m?.symbol!==symbols[code]||
     m.interval!=='1d'||m.unit!=='toman'||m.currency!=='IRT'||m.source!=='TGJU'||m.count!==a.length)throw Error('آرشیو نامعتبر است.');
  const values={},seen=new Set();
  for(const x of a){
   const ts=Date.parse(x?.t);
   if(!Number.isFinite(ts)||ts<1262304000000||ts>at(today))continue;
   const day=B.dayNumber(ts);
   if(day>=today)continue;
   if(seen.has(day)){delete values[day];continue}
   seen.add(day);
   if(!price(code,x.close)||!(x.low>0&&x.low<=x.close&&x.close<=x.high)||
      !Array.isArray(x.quality)||x.quality.length)continue;
   const {y,m,d}=B.localDay(ts);
   if(x.date_jalali===[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('/'))values[day]=x.close;
  }
  if(!Object.keys(values).length)throw Error('بدون قیمت معتبر');
  return values;
 }
 const get=id=>{try{return JSON.parse(localStorage.getItem(id))}catch{return null}};
 const flights=new Map();
 async function quotes(code,today){
  if(!Object.hasOwn(symbols,code))return {};
  const id='plus.history.1.'+code,cache=get(id),values={};
  for(const [day,n] of Object.entries(cache?.values||{}))
   if(/^\d{5}$/.test(day)&&Number(day)<today&&price(code,n))values[day]=n;
  async function past(){
   if(cache?.day===today&&Object.keys(values).length)return;
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
   try{
    const r=await fetch('https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data/history/'+symbols[code]+'.json',
      {credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:ctrl.signal});
    if(!r.ok||Number(r.headers.get('Content-Length'))>4000000)return;
    const data=archive(code,await r.json(),today);
    for(const day of Object.keys(values))delete values[day];
    Object.assign(values,data);
    localStorage.setItem(id,JSON.stringify({values,day:today}));
   }catch{}finally{clearTimeout(timer)}
  }
  async function current(){
   const old=Market.merge(get('plus.market.1.prices'),get(id+'.current'))[code];
   let q=old;
   if(!old||!Market.today(old.at,Date.now())||Date.now()-old.at>1800000)
    q=(await Market.load()).prices[code]||old;
   if(q&&B.dayNumber(q.at)===today){
    try{localStorage.setItem(id+'.current',JSON.stringify({[code]:q}))}catch{}
    if(q.conflict||price(code,q.amount))return q;
   }
  }
  const key=id+today;
  if(!flights.has(key))flights.set(key,Promise.all([past(),current()]).then(([,q])=>{
   if(q&&!q.conflict)values[today]=q.amount;
   return {values,time:q?.at,conflict:!!q?.conflict};
  }).finally(()=>flights.delete(key)));
  return flights.get(key);
 }
 return {at,archive,quotes,performance};
})();
if(typeof module!=='undefined')module.exports=Score;
