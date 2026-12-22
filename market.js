'use strict';
// Fixed public feeds. No identifiers, watch lists or journal data in requests.
const Market=(()=>{
 const B=typeof module==='undefined'?Book:require('./book');
 const sources=['https://raw.githubusercontent.com/ahmadr59-ops/Sarafi-APP/rates/rates.json','https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data/latest.json'];
 const labels={...B.names,GOLD18:'طلای ۱۸ عیار',SEKE:'سکه امامی',ONS:'اونس طلا',BTC:'بیت‌کوین'};
 const codes=Object.keys(labels);
 const limits={USD:10000,EUR:10000,AED:1000,TRY:100,GBP:10000,CAD:10000,CNY:1000};
 const specs={
  ...Object.fromEntries(Object.entries(limits).map(([c,min])=>[c,[c+'_IRR_FREE','unit','IRR',min,c==='USD'?10000000:15000000]])),
  GOLD18:['GOLD_18K_IRR','gram','IRR',100000,500000000],SEKE:['COIN_EMAMI_IRR','coin','IRR',1000000,5000000000],
  ONS:['XAU_USD','troy_ounce','USD',500,20000],BTC:['BTC_USD','unit','USD',1000,2000000]
 };
 const dollar=c=>specs[c][2]==='USD';
 const today=(at,now)=>Number.isSafeInteger(at)&&at>0&&at<=now+300000&&B.dayNumber(at)===B.dayNumber(now);
 function valid(code,q,now){
  const [,,,min,max]=specs[code];
  return q&&Number.isSafeInteger(q.at)&&q.at>0&&q.at<=now+300000&&
   (dollar(code)?Number.isFinite(q.amount):Number.isSafeInteger(q.amount))&&q.amount>=min&&q.amount<=max&&
   (q.source==='TGJU'||code==='BTC'&&['Coinbase','CoinGecko','Binance'].includes(q.source));
 }
 const time=t=>typeof t==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(t)?Date.parse(t):NaN;
 function quotes(feed,backup,now=Date.now()){
  const out={},rows=Object.values(backup?.data?.categories||{}).flat();
  const stamp=feed?.updatedMs,day=today(stamp,now)?B.localDay(stamp):null;
  const primary=feed?.v===2&&day&&time(feed.updatedAt)===Math.floor(stamp/1000)*1000&&
   day.y===feed.jalali?.y&&day.m===feed.jalali.m+1&&day.d===feed.jalali.d;
  for(const code of codes){
   const raw=feed?.rates?.[code];
   if(primary&&raw?.stale===false&&raw.proxy===false&&raw.fetchedMs===stamp){
    const q={amount:dollar(code)?raw.usd:raw.toman,at:stamp,source:raw.source};
    if(valid(code,q,now))out[code]=q;
   }
   const [symbol,unit,currency]=specs[code],hits=rows.filter(x=>x?.symbol===symbol),x=hits[0];
   if(hits.length!==1||x.unit!==unit||x.unit_size!==1||x.currency!==currency||x.stale!==false||
      !Array.isArray(x.quality)||x.quality.length||!Number.isFinite(x.price))continue;
   const alt={amount:dollar(code)?x.price:x.price/10,at:time(x.timestamp),backup:true,
    source:x.source==='tgju'?'TGJU':x.source==='binance'?'Binance':''};
   if(!today(alt.at,now)||!valid(code,alt,now))continue;
   const a=out[code];
   if(a&&Math.abs(a.amount-alt.amount)>a.amount*0.05){
    // Both files may originate from the same vendor. Never silently settle a discrepancy.
    out[code]={...a,conflict:true,other:alt.amount};
   }else if(!a||alt.at>a.at)out[code]=alt;
  }
  return out;
 }
 function inspect(feed,backup,now=Date.now()){
  const prices=quotes(feed,backup,now);
  if(Object.keys(prices).length)return {prices,status:'fresh'};
  if(!feed&&!backup)return {prices,status:'unavailable'};
  const at=feed?.updatedMs;
  if(Number.isSafeInteger(at)&&at>0&&at<now&&B.dayNumber(at)<B.dayNumber(now)&&Object.keys(quotes(feed,null,at)).length){
   return {prices,status:'older',at};
  }
  return {prices,status:'invalid'};
 }
 // Cached public quotes are for display only. Re-validate before rendering.
 function merge(cache,prices,now=Date.now()){
  const out={};
  for(const code of codes){
   const old=cache?.[code],q=prices?.[code];
   const prev=valid(code,old,now)?old:null;
   const best=valid(code,q,now)&&(!prev||q.at>=prev.at)?q:prev;
   if(!best)continue;
   out[code]={amount:best.amount,at:best.at,source:best.source,backup:!!best.backup,
    ...(best.conflict?{conflict:true,other:Number.isFinite(best.other)?best.other:null}:{})};
  }
  return out;
 }
 function plan(book,prices,now=Date.now(),events=[]){
  const s=book.state,rows=[],reversed=new Set();
  for(const e of events)if(e.kind==='rate'&&e.observed&&book.voided.has(e.id))reversed.add(e.currency+'@'+e.observed);
  for(const code of Object.keys(B.names)){
   const q=prices[code];if(!valid(code,q,now)||!today(q.at,now))continue;
   const prev=book.rows.findLast(r=>r.kind==='rate'&&r.currency===code);
   const held=s.qty[code]>0,rate=s.rates[code]||(held?Math.round(s.basis[code]*100/s.qty[code]):0);
   const manual=!!prev&&!prev.observed&&today(prev.at,now);
   const same=prev&&(prev.observed>=q.at||prev.amount===q.amount&&today(prev.at,now));
   const jump=!!rate&&Math.abs(q.amount-rate)>rate*0.15;
   const undone=reversed.has(code+'@'+q.at);
   const reason=manual?'نرخ دستی امروز محفوظ است':same?(q.amount===prev.amount?'نرخ دفتر به‌روز است':'زمان قیمت از نرخ دفتر جدیدتر نیست'):q.conflict?'اختلاف دو منبع بیش از ۵٪':jump?'تغییر بیش از ۱۵٪':undone?'قبلاً برگشت خورده':'';
   rows.push({code,q,rate,reason,selectable:!manual&&!same,auto:held&&!reason});
  }
  return rows;
 }
 async function load(signal){
  const get=async url=>{
   const ctrl=new AbortController(),stop=()=>ctrl.abort(),timer=setTimeout(stop,8000);
   signal?.addEventListener('abort',stop,{once:true});
   try{
    if(signal?.aborted)return null;
    const r=await fetch(url,{signal:ctrl.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
    if(r.ok&&Number(r.headers?.get('Content-Length')||0)<4000000)return await r.json();
   }catch{}finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
   return null;
  };
  return inspect(...await Promise.all(sources.map(get)));
 }
 return {quotes,inspect,load,merge,plan,labels,codes,dollar,today};
})();
if(typeof module!=='undefined')module.exports=Market;
