'use strict';
const test=require('node:test'),a=require('node:assert/strict'),B=require('../book'),M=require('../market');
const now=Date.UTC(2026,11,22,10),hour=3600000;
function feed(rates,at=now){
 const d=B.localDay(at);
 return {v:2,updatedMs:at,updatedAt:new Date(at).toISOString(),jalali:{...d,m:d.m-1},rates:Object.fromEntries(Object.entries(rates).map(([code,value])=>[code,{...value,source:'TGJU',stale:false,proxy:false,fetchedMs:at}]))};
}
function backup(...rows){return {data:{categories:{all:rows.map(r=>({timestamp:new Date(now).toISOString(),unit:'unit',unit_size:1,source:'tgju',currency:'IRR',quality:[],stale:false,...r}))}}}}
const usd={symbol:'USD_IRR_FREE',price:1100000},gold={symbol:'GOLD_18K_IRR',price:245000000,unit:'gram'};
const open={at:now-hour,id:'base',kind:'fxStart',currency:'USD',amount:1000000,quantity:1000};
const quote=(v,t=now)=>M.quotes(feed({USD:{toman:v}},t),null,now);
const read=(events,prices)=>M.plan(B.read(events,true),prices,now,events)[0];
test('public commodities use separate units, bounded values and qualified timestamps',()=>{
 const board=M.quotes(feed({ONS:{usd:3560.25},BTC:{usd:66000},GOLD18:{toman:24500000},SEKE:{toman:250000000}}),null,now);
 a.equal(M.codes.length,11);a.equal(board.ONS.amount,3560.25);a.equal(board.SEKE.amount,250000000);
 a.deepEqual(M.plan(B.read([open],true),board,now),[]);
 const alt=M.quotes(null,backup(gold,{symbol:'COIN_EMAMI_IRR',unit:'coin',price:2400000000},
  {symbol:'BTC_USD',source:'binance',currency:'USD',price:50000.25},
  {symbol:'XAU_USD',unit:'troy_ounce',currency:'USD',price:3400}),now);
 a.equal(alt.GOLD18.amount,24500000);a.equal(alt.SEKE.amount,240000000);a.equal(alt.BTC.amount,50000.25);a.equal(alt.ONS.amount,3400);
 for(const bad of [{unit:'coin'},{unit_size:2},{currency:'IRT'},{price:1},{price:'245000000'},{timestamp:new Date(now+hour).toISOString()},{quality:['stale']}])
  a.deepEqual(M.quotes(null,backup({...gold,...bad}),now),{});
 a.deepEqual(M.quotes(null,backup(gold,gold),now),{});
});
test('a more recent backup cannot silently override a conflicting primary',()=>{
 const p=feed({USD:{toman:100000}},now-hour);
 const q=M.quotes(p,backup(usd),now);
 a.equal(q.USD.amount,100000);a.equal(q.USD.other,110000);a.equal(read([open],q).auto,false);
 const ok=M.quotes(p,backup({...usd,price:1030000}),now);
 a.equal(ok.USD.amount,103000);a.equal(ok.USD.backup,true);a.equal(read([open],ok).auto,true);
 a.equal(M.merge(ok,quote(100000,now-hour),now).USD.amount,103000);
});
test('day changes at Tehran midnight, not at UTC midnight or after 24 hours',()=>{
 const midnight=Date.UTC(2026,11,22,20,30);
 const p=feed({USD:{toman:100000}},midnight-1000);
 a.equal(M.inspect(p,null,midnight-10).status,'fresh');
 a.equal(M.inspect(p,null,midnight).status,'older');
 a.equal(M.merge(M.quotes(p,null,midnight-1),{},midnight).USD.at,midnight-1000);
 a.deepEqual(M.plan(B.read([open],true),M.quotes(p,null,midnight-1),midnight),[]);
});
test('manual rates, reversals, unheld assets, duplicate values and price jumps require appropriate guards',()=>{
 const q=quote(110000),r={at:now,id:'r',kind:'rate',amount:105000,currency:'USD'};
 a.equal(read([],q).auto,false);a.equal(read([open],q).auto,true);
 a.equal(read([open],quote(115000)).auto,true);
 a.equal(read([open],quote(115001)).auto,false);
 a.equal(read([open,r],q).selectable,false);
 const observed={...r,observed:now,amount:110000};
 a.equal(read([open,observed],q).selectable,false);
 a.equal(read([open,observed],quote(140000)).selectable,false);
 a.equal(read([open,observed],quote(140000)).auto,false);
 a.equal(read([open,{...observed,observed:now-1000}],q).selectable,false);
 const revoked=[open,observed,{id:'u',kind:'reverse',target:'r',at:now}];
 a.equal(read(revoked,q).auto,false);
 const b=B.read([open,observed],true);
 a.deepEqual([b.state.income,b.state.expense,b.state.realized.USD,b.state.basis.USD,b.summary.cash,b.summary.net],[0,0,0,1000000,0,1100000]);
});
test('one broken source is isolated and public requests omit private context',async t=>{
 let calls=0;
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  calls++;a.equal(opts.credentials,'omit');a.equal(opts.referrerPolicy,'no-referrer');a.equal(opts.redirect,'error');
  a.equal(new URL(url).search,'');a.ok(!opts.body&&!opts.headers);
  if(url.includes('Sarafi-APP'))throw Error('unreachable');
  return {ok:true,json:async()=>backup({...gold,timestamp:new Date().toISOString()})};
 });
 const r=await M.load();a.equal(calls,2);a.equal(r.prices.GOLD18.amount,24500000);
});
