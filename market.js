'use strict';
// Fixed public documents. No user identifiers, journal data or credentials in requests.
const Market=(()=>{
 const B=typeof module==='undefined'?Book:require('./book');
 const sources=['https://raw.githubusercontent.com/ahmadr59-ops/Sarafi-APP/rates/rates.json','https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data/latest.json'];
 const minimum={USD:10000,EUR:10000,AED:1000,TRY:100,GBP:10000,CAD:10000,CNY:1000};
 function quotes(feed,backup,now=Date.now()){
  const out={},rows=Object.values(backup?.data?.categories||{}).flat();
  const offer=(code,amount,at)=>{
   if(!Number.isSafeInteger(amount)||amount<minimum[code]||amount>15000000||
    !Number.isSafeInteger(at)||at<1||at>now+300000||B.dayNumber(at)!==B.dayNumber(now)||at<=(out[code]?.at||0))return;
   out[code]={amount,at};
  };
  for(const c of Object.keys(B.names)){
   const q=feed?.rates?.[c];
   if(feed?.v===2&&q?.source==='TGJU'&&q.stale===false&&q.proxy===false&&
     q.fetchedMs===feed.updatedMs&&Number.isSafeInteger(q.fetchedMs)&&q.fetchedMs>0&&q.fetchedMs<=now+300000&&
     Date.parse(feed.updatedAt)===Math.floor(q.fetchedMs/1000)*1000){
     const day=B.localDay(q.fetchedMs);
     if(day.y===feed.jalali?.y&&day.m===feed.jalali.m+1&&day.d===feed.jalali.d)offer(c,q.toman,q.fetchedMs);
   }
   const hits=rows.filter(x=>x?.symbol===c+'_IRR_FREE'),x=hits[0];
   if(hits.length===1&&x.source==='tgju'&&x.unit==='unit'&&x.unit_size===1&&x.currency==='IRR'&&
    x.stale===false&&Array.isArray(x.quality)&&!x.quality.length&&Number.isSafeInteger(x.price)&&
    typeof x.timestamp==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(x.timestamp))offer(c,x.price/10,Date.parse(x.timestamp));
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
 async function load(){
  const get=async url=>{
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),7000);
   try{
    const r=await fetch(url,{signal:ctrl.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
    if(r.ok)return await r.json();
   }catch{}finally{clearTimeout(timer)}
   return null;
  };
  return inspect(...await Promise.all(sources.map(get)));
 }
 return {quotes,inspect,load};
})();
if(typeof module!=='undefined')module.exports=Market;
