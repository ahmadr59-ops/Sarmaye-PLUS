'use strict';
// A single walk of resolved entries builds sparse daily closing positions.
// No price or calculated value is posted to the user's journal.
const Wealth=(()=>{
 const B=typeof module==='undefined'?Book:require('./book');
 const S=typeof module==='undefined'?Score:require('./score');
 const groups=['home','fx','fund','bank','claims'];
 const keys=['income','expense','rent','repairs','home','gain','fx','fund','opening','translation','other'];
 const sum=(...xs)=>xs.reduce(B.cashAdd,0);
 const blankTotals=S.performance([]);
 function quote(source,d,today){
  const values=source?.values||{};
  if(values[d]>0)return {value:values[d],kind:'quote',source:d};
  let a=d-1,b=d+1;
  while(a>=d-3&&!values[a])a--;
  while(b<=d+3&&!values[b])b++;
  if(values[a]&&values[b]&&b-a<=4&&b<=today&&Math.abs(values[b]-values[a])*100<=5*values[a])
   return {value:values[a]*(values[b]/values[a])**((d-a)/(b-a)),kind:'estimate',source:a};
  if(d===today&&!source?.conflict&&values[a]&&d-a<=3)return {value:values[a],kind:'last',source:a};
  return {value:null,kind:'missing'};
 }
 function position(s){
  const t=B.totals(s),fund=Object.keys(s.investments||{}).reduce((n,k)=>sum(n,s.cash[k]),0);
  const held=Object.keys(s.qty).filter(k=>s.qty[k]);
  return {t,fund,usd:s.qty.USD/100,usdValue:B.fxValue(s,'USD'),basis:Object.values(s.basis).reduce(B.cashAdd,0),
   marks:held.map(k=>[k,s.rates[k],s.rateDates?.[k]])};
 }
 function build(book,blank,section){
  const history=B.propertySchedule(book.rows),frames=[],initial=position(B.initial(blank));
  let previous;
  const marks=new Map();
  B.closing(book.rows,blank,Infinity,(s,r,next)=>{
   const day=B.dayNumber(r.at);
   if(previous?.day!==day){
    previous={day,rows:[]};frames.push(previous);
   }
   previous.rows.push(r);
   if(r.kind==='investMark'||r.kind==='investDelta'||r.kind==='newAccount'&&r.role==='investment'||r.kind==='bankRecord'&&r.entry==='revaluation')
    marks.set(r.kind==='newAccount'?r.id:r.account,day);
   if(!next||B.dayNumber(next.at)!==day){
    previous.pos=position(s);
    previous.fundFresh=Object.keys(s.investments||{}).every(k=>!s.cash[k]||marks.get(k)===day);
   }
  });
  // Positions must be frozen at each close, never retain a mutable replay state.
  const first=Math.min(frames[0]?.day??Infinity,...Array.from(history.homes.values(),h=>h.list[0][0]));
  function range(start,end,scope='home',unit='irt',prices={},interpolate=false,today=B.dayNumber(Date.now())){
   const has=k=>scope==='home'||scope===k,fin=has('finance'),fx=has('exchange'),estate=has('property');
   const series=[],rows=[],lo=Math.max(first,start);
   let j=-1;
   for(let i=lo-1;i<=end;i++){
    while(frames[j+1]?.day<=i)j++;
    const frame=frames[j],pos=frame?.pos||initial,t=pos.t;
    const daily=frame?.day===i?frame.rows:[],local=scope==='home'?daily:daily.filter(r=>section(r)===scope);
    if(i>=lo)rows.push(...local);
    const v=local.length?S.performance(local):blankTotals;
    const usd=quote(prices.usd,i,today),gold=quote(prices.gold,i,today);
    const currency=unit==='irt'?{value:1,kind:'quote'}:unit==='usd'?usd:gold;
    const den=fx&&unit==='gold'&&pos.usd&&!usd.value?null:currency.value,remark=fx&&unit!=='irt'&&pos.usd&&usd.value;
    const adjustment=remark?pos.usd*usd.value-pos.usdValue:0;
    const correction=estate?history.offset(i):0;
    let approx=0,missing=false,estimated=false;
    if(estate)for(const h of history.homes.values()){
      const m=history.value(h,i,interpolate);
      if(m.estimated){estimated=true;approx+=m.price-history.value(h,i).price}
      if(m.missing)missing=true;
    }
    const mark={kind:estimated?'estimate':'recorded'};
    const raw={bank:fin?sum(t.cash,-pos.fund):0,fund:fin?pos.fund:0,
     fx:fx?t.foreign+adjustment:0,home:estate?t.property+correction+approx:0,
     claims:(fx?t.prepaid:0)+(estate?t.receivables||0:0)};
    const debtRaw=(fin?t.principal:0)+(fx?t.unpaid:0)+(estate?t.partners+t.deposits:0);
    const grossRaw=unit==='irt'?sum(...Object.values(raw)):Object.values(raw).reduce((a,b)=>a+b,0);
    const netRaw=unit==='irt'?sum(grossRaw,-debtRaw):grossRaw-debtRaw;
    const values=Object.fromEntries(groups.map(k=>[k,den?raw[k]/den:null]));
    const implied=estimated||currency.kind!=='quote'||!!remark&&usd.kind!=='quote';
    const unpriced=fx?pos.marks.filter(([k,rate,at])=>k==='USD'&&remark?false:!rate||!at||B.dayNumber(at)<i).map(x=>x[0]):[];
    const h={income:sum(v.income,-v.rent),expense:sum(v.expense,-v.repair),rent:v.rent,repairs:v.repair};
    const opening=sum(v.opening,estate?history.opener.get(i)||0:0);
    const flow=fx&&remark?daily.reduce((n,e)=>{
     if(e.kind==='fxStart'&&e.currency==='USD'||e.kind==='buy'&&e.external&&e.currency==='USD')
      return n+e.quantity/100*usd.value-e.diff.fx;
     if(e.kind==='sell'&&e.external&&e.currency==='USD')return n-e.quantity/100*usd.value-e.diff.fx;
     return n;
    },0):0;
    const baseline=i===first-1&&i===lo-1&&netRaw===0&&debtRaw===0&&!den;
    series[i]={i,baseline,fundFresh:frame?.day===i&&frame.fundFresh,net:baseline?0:den?netRaw/den:null,gross:den?grossRaw/den:null,debt:den?debtRaw/den:null,netRaw,
      values,raw,h,usd,gold,implied,mark,den:baseline?1:den,unpriced,missing,unknown:fin&&!!t.unknown,
      correction:correction+approx,adjustment,opening:opening+flow,propertyOpening:opening-v.opening,fxOpening:flow,v,daily,pos};
   }
   return {series,rows,start:lo,end,scope,unit,first};
  }
  return {range,history,first};
 }
 function summarize(q){
  const {series,start,end,unit,scope}=q;
  if(!series[end])return null;
  const a=series[start-1],b=series[end],parts=Object.fromEntries(keys.map(k=>[k,0])),entries=[];
  const add=(x,y)=>unit==='irt'?sum(x,y):x+y;
  let product=1,anchor=a,uncertain=a.unknown||a.missing,gaps=0,approx=false;
  const valid=p=>p.den&&!p.unpriced.length&&!p.implied&&(!p.pos.fund||p.fundFresh);
  for(let i=start;i<=end;i++){
   const x=series[i-1],p=series[i],v=p.v,h=p.h,m=p.den;
   uncertain ||= p.unknown||p.missing||p.daily.some(e=>e.kind==='payment'&&e.diff.allocation?.interest==null);
   approx ||= p.implied&&!!p.den;
   if(!m||!x.den){gaps++;product=null;continue}
   const correction=p.correction-x.correction,adjust=p.adjustment-x.adjustment;
   const flows={income:h.income,expense:-h.expense,rent:h.rent,repairs:-h.repairs,
    home:v.property+correction-p.propertyOpening,gain:v.gain,
    fx:v.fx+adjust-p.fxOpening,fund:v.investment,opening:p.opening,translation:0};
   // Historical property corrections and changes of basis are separate
   // from gains and losses on a newly declared foreign balance.
   const change=add(p.netRaw,-x.netRaw);
   flows.other=add(change,-Object.values(flows).reduce(add,0));
   flows.translation=x.net*(x.den-m);
   for(const k of keys){
    const amount=flows[k]/m;
    parts[k]=add(parts[k],amount);
    if(amount)entries.push({i,k,v:amount});
   }
   // Daily closing convention. Withhold returns on unsupported settlement
   // histories, missing valuations or external movements without a clear basis.
   if(scope!=='home'||p.daily.some(e=>['bankRecord','priorFx','deliver','settle','order','propertyMirror'].includes(e.kind)||e.external))product=null;
   const base=anchor.values.fx+anchor.values.fund;
   const investment=p.raw.fx+p.raw.fund;
   const gain=flows.gain+flows.fx+flows.fund;
   const capital=investment-x.raw.fx-x.raw.fund-gain;
   if(i===end||Math.abs(capital)>.00001){
    if(base<=0||!valid(anchor)||!valid(p)||investment-capital<0)product=null;
    if(product!==null)product*=(investment-capital)/m/base;
    anchor=p;
   }
  }
  const income=add(parts.income,parts.rent),expense=-add(parts.expense,parts.repairs);
  const change=gaps?null:add(add(b.net,-a.net),-parts.opening);
  return {...q,a,b,parts,entries,income,expense,saved:add(income,-expense),change,gaps,uncertain,approx,
   percent:!gaps&&!uncertain&&a.net>0?100*change/a.net:null,twr:uncertain||product===null||!Number.isFinite(product)?null:(product-1)*100};
 }
 return {build,quote,groups,keys,summarize};
})();
if(typeof module!=='undefined')module.exports=Wealth;
