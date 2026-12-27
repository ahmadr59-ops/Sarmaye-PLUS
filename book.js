/* A single ordered journal. Bank amounts in tomans with one-rial precision, FX quantities in hundredths.
   Reports are projections only. A confirmed reversal retains the original event. */
const Book = (()=>{
'use strict';
const names={USD:'دلار آمریکا',EUR:'یورو',CNY:'یوان چین',AED:'درهم امارات',TRY:'لیر ترکیه',GBP:'پوند انگلیس',CAD:'دلار کانادا'};
const rates={USD:100000,EUR:117000,CNY:14000,AED:27200,TRY:2400,GBP:136000,CAD:73000};
const accounts={main:'حساب روزمره',save:'پس‌انداز',wallet:'کیف پول'};
const places={flat:'آپارتمان بهار',shop:'واحد تجاری'};
const propertyTypes={res:'مسکونی',villa:'ویلا',com:'تجاری',office:'اداری',store:'انبار',factory:'صنعتی',parcel:'زمین',flat:'آپارتمان',house:'خانه',shop:'مغازه',garden:'باغ',orchard:'باغچه',plot:'باغچه',land:'زمین مسکونی',farm:'زمین کشاورزی',other:'سایر'};
const propertyUsages=['','res','com','office','farm','industry','mixed','other'];
const propertyModes=['','own','empty','invest','building','repair','sold'];
const appraisalSources=['','similar','expert','personal','listing','unknown'];
const historyKinds=['bankRecord','priorFx','priorRent','priorDeposit'];
const types={locationConfig:'مدیریت محل نگهداری ارز',orderMeta:'ویرایش معاملهٔ مرحله‌ای',placeMeta:'ویرایش مشخصات ملک',leaseMeta:'ویرایش قرارداد اجاره',tenantRecord:'ثبت مشخصات مستأجر',propertyConfig:'تنظیمات یادآور املاک',chequeMeta:'ویرایش مشخصات چک',rentTarget:'تغییر ماه اجاره',accountMeta:'ویرایش مشخصات حساب',balanceAdjust:'اصلاح ماندهٔ حساب',mergeAccount:'ادغام حساب',categoryConfig:'تنظیم دسته‌بندی',recurring:'تراکنش تکراری',recurringSkip:'رد نوبت تکراری',loanMeta:'ویرایش مشخصات وام',smsRule:'قاعدهٔ دسته‌بندی پیامک',wealthPlan:'برنامهٔ نقدینگی',propertyMirror:'تطبیق حساب نمایندهٔ املاک',recoverCost:'دریافت سهم هزینه از شریک',chequeLink:'اتصال چک به اجاره',fxCount:'شمارش ارز',cheque:'ثبت چک',chequeState:'وضعیت چک',budget:'بودجهٔ ماهانه',investDelta:'تغییر ارزش سرمایه‌گذاری',payPartner:'تسویه با شریک',closeLease:'پایان قرارداد',investMark:'ارزش‌گذاری سرمایه‌گذاری',fxStart:'موجودی اولیه ارز',fxSpend:'خرج ارز',fxSwap:'تبدیل ارز',bankRecord:'گردش حساب قبلی',priorFx:'سابقهٔ ارز',priorRent:'رسید اجارهٔ قبلی',priorDeposit:'رسید ودیعهٔ قبلی',fxMark:'سابقهٔ ارزش‌گذاری صرافی',custody:'محل‌های نگهداری ارز',relocate:'جابه‌جایی ارز',renewal:'تمدید اجاره',order:'معاملهٔ مرحله‌ای',settle:'تسویهٔ ارز',deliver:'تحویل ارز',balanceCheck:'ماندهٔ اصل وام',loan:'وام جاری',payment:'پرداخت قسط',newAccount:'افزودن حساب',newPlace:'افزودن ملک',lease:'قرارداد اجاره',expense:'هزینه',income:'درآمد',transfer:'انتقال وجه',buy:'خرید ارز',sell:'فروش ارز',rate:'نرخ ارز',rent:'دریافت اجاره',repair:'هزینهٔ ملک',deposit:'دریافت ودیعه',refund:'استرداد ودیعه',mark:'ارزش‌گذاری ملک'};
const fx=['buy','sell','rate'], estate=['rent','repair','deposit','refund','mark'];
const sum=o=>Object.values(o).reduce((x,y)=>x+y,0);
const valid=(x,msg='مبلغ خارج از محدوده است')=>{if(!x)throw Error(msg)};
const natural=x=>Number.isSafeInteger(x)&&x>0;
// Whole tomans retain their original range. For sub-toman values require a
// reversible conversion to integral rials, including after each addition.
function cashValue(x){
 if(Number.isSafeInteger(x))return true;
 return Number.isFinite(x)&&Math.abs(x)<2**49&&Number.isSafeInteger(x*10)&&x*10/10===x;
}
// Build the proposal from decimal digits. Binary multiplication can push a
// value just below a half-rial tie over the boundary. Never drop a tiny row.
function rialProposal(x){
 if(!Number.isFinite(x)||x<0.05||x>=2**49||cashValue(x))return null;
 const [whole,tail='']=String(x).split('.');
 if(!/^\d+$/.test(whole)||!/^\d{2,}$/.test(tail))return null;
 const n=BigInt(whole)*10n+BigInt(tail[0])+(tail[1]>='5'?1n:0n);
 const next=Number(n)/10;
 return cashValue(next)&&toRials(next)===n?next:null;
}
function toRials(x){
 valid(cashValue(x),'مبلغ باید با دقت یک ریال قابل نمایش باشد.');
 return Number.isInteger(x)?BigInt(x)*10n:BigInt(x*10);
}
function fromRials(n){
 const x=n%10n===0n?Number(n/10n):Number(n)/10;
 valid(cashValue(x)&&toRials(x)===n,'مانده از محدودهٔ دقیق ریالی خارج است.');
 return x;
}
function cashAdd(a,b){
 if(Number.isSafeInteger(a)&&Number.isSafeInteger(b)){
  const n=a+b;valid(Number.isSafeInteger(n));return n;
 }
 return fromRials(toRials(a)+toRials(b));
}
const bankAmount=(kind,x)=>['income','expense','newAccount','transfer','fxMark','bankRecord','propertyMirror','balanceAdjust','mergeAccount','recurring'].includes(kind)&&cashValue(x);
const assetCodes=['USD','EUR','AED','TRY','GBP','CAD','CNY','GOLD18','SEKE','BAHAR','HALF','QUARTER','BTC'];
const coinCodes=['SEKE','BAHAR','HALF','QUARTER'];
const validHorizons=[0,1,7,30,31];
function checkAccountMeta(e){
 const out={};
 if(e.bank!==undefined){valid(typeof e.bank==='string'&&e.bank.length<=48,'نام بانک معتبر نیست.');out.bank=e.bank.trim()}
 if(e.accountNo!==undefined){valid(typeof e.accountNo==='string'&&e.accountNo.length<=36,'شماره حساب معتبر نیست.');out.accountNo=e.accountNo.trim()}
 if(e.card!==undefined){
  valid(typeof e.card==='string','شماره کارت معتبر نیست.');
  const digits=e.card.replace(/[\s-]/g,'');
  valid(!digits||/^\d{16}$/.test(digits),'شماره کارت باید ۱۶ رقم باشد.');
  out.card=digits;
 }
 if(e.expiry!==undefined){
  valid(typeof e.expiry==='string','تاریخ انقضا معتبر نیست.');
  const ex=e.expiry.trim();
  valid(!ex||/^\d{2}\/(?:0[1-9]|1[0-2])$/.test(ex),'تاریخ انقضا باید به صورت سال/ماه (مثلاً ۰۶/۰۹) باشد.');
  out.expiry=ex;
 }
 if(e.iban!==undefined){
  valid(typeof e.iban==='string','شماره شبا معتبر نیست.');
  const ib=e.iban.replace(/[\s-]/g,'').toUpperCase();
  valid(!ib||/^IR\d{24}$/.test(ib),'شماره شبا باید با IR شروع شود و ۲۶ نویسه باشد.');
  out.iban=ib;
 }
 if(e.color!==undefined){
  valid(typeof e.color==='string'&&(!e.color||/^#[0-9a-fA-F]{6}$/.test(e.color)),'کد رنگ معتبر نیست.');
  out.color=e.color;
 }
 if(e.assetCode!==undefined){
  valid(typeof e.assetCode==='string'&&(!e.assetCode||assetCodes.includes(e.assetCode)),'نوع دارایی معتبر نیست.');
  out.assetCode=e.assetCode;
 }
 if(e.assetUnits!==undefined){
  valid(e.assetUnits===null||natural(e.assetUnits),'تعداد یا وزن دارایی معتبر نیست.');
  if(e.assetUnits!==null&&coinCodes.includes(out.assetCode||e.assetCode))valid(e.assetUnits%1000===0,'تعداد سکه باید عدد صحیح باشد.');
  out.assetUnits=e.assetUnits;
 }
 if(e.horizon!==undefined){
  valid(validHorizons.includes(e.horizon),'بازهٔ نقدشوندگی معتبر نیست.');
  out.horizon=e.horizon;
 }
 return out;
}
function checkPlaceFields(e){
 const out={};
 if(e.usage!==undefined){valid(typeof e.usage==='string'&&propertyUsages.includes(e.usage),'کاربری ملک معتبر نیست.');out.usage=e.usage}
 if(e.mode!==undefined){valid(typeof e.mode==='string'&&propertyModes.includes(e.mode),'وضعیت بهره‌برداری ملک معتبر نیست.');out.mode=e.mode}
 if(e.address!==undefined){valid(typeof e.address==='string'&&e.address.length<=160,'نشانی ملک طولانی است.');out.address=e.address.trim()}
 if(e.alias!==undefined){valid(typeof e.alias==='string'&&e.alias.length<=36,'نام کوتاه ملک طولانی است.');out.alias=e.alias.trim()}
 if(e.note!==undefined){valid(typeof e.note==='string'&&e.note.length<=200,'یادداشت ملک طولانی است.');out.note=e.note.trim()}
 if(e.area!==undefined){valid(e.area===null||typeof e.area==='number'&&Number.isFinite(e.area)&&e.area>0&&e.area<=1e8,'مساحت ملک معتبر نیست.');out.area=e.area}
 if(e.builtArea!==undefined){valid(e.builtArea===null||typeof e.builtArea==='number'&&Number.isFinite(e.builtArea)&&e.builtArea>0&&e.builtArea<=1e8,'زیربنا معتبر نیست.');out.builtArea=e.builtArea}
 if(e.yearBuilt!==undefined){valid(e.yearBuilt===null||Number.isInteger(e.yearBuilt)&&e.yearBuilt>=1200&&e.yearBuilt<=1500,'سال ساخت شمسی معتبر نیست.');out.yearBuilt=e.yearBuilt}
 if(e.excludeWealth!==undefined){valid(typeof e.excludeWealth==='boolean');out.excludeWealth=e.excludeWealth}
 if(e.purchase!==undefined){
  if(e.purchase===null)out.purchase=null;
  else{
   const q=e.purchase;
   valid(q&&natural(q.at)&&q.at<=8640000000000000&&natural(q.value)&&Number.isSafeInteger(q.fees)&&q.fees>=0,'اطلاعات خرید ملک معتبر نیست.');
   if(q.usdRate!=null)valid(natural(q.usdRate),'نرخ دلار خرید معتبر نیست.');
   if(q.goldRate!=null)valid(natural(q.goldRate),'نرخ طلای خرید معتبر نیست.');
   out.purchase={at:q.at,value:q.value,fees:q.fees,...(q.usdRate?{usdRate:q.usdRate}:{}),...(q.goldRate?{goldRate:q.goldRate}:{})};
  }
 }
 return out;
}
function mul(q,p){valid(natural(p)&&Number.isSafeInteger(q)&&q>=0);const n=Number((BigInt(q)*BigInt(p)+50n)/100n);valid(Number.isSafeInteger(n));return n}
// Persian billing periods have one-based months. Dates are evaluated in Tehran.
const calendar=new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{timeZone:'Asia/Tehran',year:'numeric',month:'numeric',day:'numeric'});
function localDay(at=Date.now()){
 const parts=Object.fromEntries(calendar.formatToParts(at).map(x=>[x.type,Number(x.value)]));
 return {y:parts.year,m:parts.month,d:parts.day};
}
const monthIndex=t=>t.y*12+t.m-1;
const lengthCache=new Map();
function days(y,m){
 if(m<7)return 31;
 if(m<12)return 30;
 if(!lengthCache.has(y)){
  const leap=[18,19,20,21,22].some(day=>{const end=localDay(Date.UTC(y+622,2,day,9));return end.y===y&&end.m===12&&end.d===30});
  lengthCache.set(y,leap?30:29);
 }
 return lengthCache.get(y);
}
function dueAt(lease,i){
 if(lease.schedule?.[i])return lease.schedule[i].date;
 const idx=monthIndex(lease.start)+i,y=Math.floor(idx/12),m=idx%12+1;
 return {y,m,d:Math.min(days(y,m),lease.start.d)};
}
function schedule(start,term,amount,offset=0){
 return Array.from({length:term},(_,i)=>({date:dueAt({start},i+offset),amount,paid:0}));
}
function allocate(l,e){
 const list=l.schedule;
 const index=e.dueIndex??list.findIndex(d=>d.paid<d.amount);
 valid(Number.isInteger(index)&&index>=0&&index<list.length&&list[index].paid<list[index].amount,'سررسید انتخابی تسویه شده یا موجود نیست.');
 let rest=e.amount;
 const parts=[];
 for(let i=index;i<list.length&&rest;i++){
   const item=list[i],a=Math.min(rest,item.amount-item.paid);
   if(!a)continue;
   item.paid+=a;rest-=a;parts.push({index:i,amount:a});
 }
 valid(!rest,'مبلغ بیشتر از ماندهٔ سررسید انتخابی و ماه‌های بعد است.');
 l.paid+=e.amount;
 return parts;
}
function period(lease,now=localDay()){
 if(lease.schedule){
   const list=lease.schedule;
   let due=0,full=0,arrears=0,advance=0,total=0;
   for(const d of list){
     total+=d.amount;
     if(monthIndex(d.date)<monthIndex(now)||monthIndex(d.date)===monthIndex(now)&&d.date.d<=now.d){
       due++;arrears+=d.amount-d.paid;
     }else advance+=d.paid;
     if(d.paid===d.amount)full++;
   }
   const index=list.findIndex(d=>d.amount>d.paid),next=list[index];
   return {due,full,arrears,advance,total,index,left:total-lease.paid,next:next?.date||null,installment:next?next.amount-next.paid:0,end:lease.end||dueAt(lease,lease.term)};
 }
 const elapsed=monthIndex(now)-monthIndex(lease.start);
 const due=Math.max(0,Math.min(lease.term,elapsed+Number(now.d>=dueAt(lease,elapsed).d)));
 const full=lease.monthly>0?Math.floor(lease.paid/lease.monthly):lease.term;
 const left=lease.term*lease.monthly-lease.paid;
 const arrears=Math.max(0,due*lease.monthly-lease.paid);
 return {due,left,arrears,full,next:full<lease.term?dueAt(lease,full):null,
   installment:left&&lease.monthly>0?lease.monthly-lease.paid%lease.monthly:0,end:dueAt(lease,lease.term)};
}
const emptyFX=()=>Object.fromEntries(Object.keys(names).map(c=>[c,0]));
function fxValue(s,c){
 return s.rates[c]?mul(s.qty[c],s.rates[c]):s.basis[c];
}
function initial(blank=false){
 if(blank)return {locations:{},stock:{},owners:{},partnerDue:{},partnerHeld:{},fullValue:{},placeMeta:{},tenants:{},propertyConfig:{remindDays:2,smsTemplate:''},orders:{},settlements:{},loans:{},accounts:{},places:{},propertyTypes:{},leases:{},basis:emptyFX(),realized:emptyFX(),cash:{},qty:emptyFX(),rates:emptyFX(),value:{},held:{},rent:{},repairs:{},income:0,expense:0};
 return {locations:{},stock:{},owners:{},partnerDue:{},partnerHeld:{},fullValue:{flat:2450000000,shop:1290000000},placeMeta:{},tenants:{},propertyConfig:{remindDays:2,smsTemplate:''},orders:{},settlements:{},loans:{},accounts:{...accounts},places:{...places},propertyTypes:{flat:'flat',shop:'shop'},leases:{},basis:{...emptyFX(),USD:235000000,EUR:99450000,CNY:70000000},realized:emptyFX(),cash:{main:284000000,save:320000000,wallet:14500000},qty:{USD:235000,EUR:85000,CNY:500000,AED:0,TRY:0,GBP:0,CAD:0},rates:{...rates},value:{flat:2450000000,shop:1290000000},held:{flat:180000000,shop:65000000},rent:{flat:0,shop:0},repairs:{flat:0,shop:0},income:0,expense:0};
}
function totals(s){
 const loans=Object.values(s.loans),unknown=loans.filter(l=>l.principal===null).length;
 const principal=loans.reduce((n,l)=>n+(l.principal||0),0),deposits=sum(s.held);
 const exposures=Object.values(s.settlements||{});
 const prepaid=sum(exposures.filter(x=>x>0)),unpaid=Math.abs(sum(exposures.filter(x=>x<0)));
 const dues=Object.values(s.partnerDue),partners=sum(dues.filter(x=>x>0)),receivables=Math.abs(sum(dues.filter(x=>x<0)))+sum(s.costDue||{});
 const cash=Object.values(s.cash).reduce(cashAdd,0),property=sum(s.value),foreign=Object.keys(names).reduce((v,c)=>v+fxValue(s,c),0),debt=partners+deposits+principal+unpaid,gross=cashAdd(cash,property+foreign+prepaid+receivables),net=cashAdd(gross,-debt);
 valid([s.income,s.expense,gross,net].every(cashValue)&&[debt,...Object.values(s.rent),...Object.values(s.repairs)].every(Number.isSafeInteger));return {partners,...(receivables?{receivables}:{}),cash,property,foreign,debt,gross,net,principal,deposits,unknown,prepaid,unpaid}
}
function validateTitle(name,existing){
 valid(typeof name==='string'&&name.trim().length>0&&name.length<=48,'نام را وارد کنید.');
 const norm=x=>x.normalize('NFKC').replaceAll('ي','ی').replaceAll('ك','ک').replace(/[\s\u200c]/g,'').toLowerCase();
 valid(norm(name)&&!Object.values(existing).some(x=>norm(x)===norm(name)),'این نام قبلاً ثبت شده است.');
}
function addLease(s,e){
 const {property:p,start,term,amount,tenant,deposit}=e;
 valid(Object.hasOwn(s.places,p),'ملک قرارداد در دفتر نیست.');
 const l=s.leases[p],renew=e.kind==='renewal';
 valid(renew?l&&e.lease===l.id:!l,'قرارداد قبلی را بررسی کنید.');
 valid(tenant&&typeof tenant==='string'&&tenant.trim()&&tenant.length<=48,'نام مستأجر را وارد کنید.');
 valid(start&&natural(start.y)&&start.y>=1300&&start.y<1500&&natural(start.m)&&start.m<=12&&natural(start.d)&&start.d<=days(start.y,start.m),'تاریخ شمسی معتبر نیست.');
 valid(natural(term)&&term<=120&&(natural(term*amount)||amount===0&&natural(deposit)),'مدت قرارداد باید بین ۱ و ۱۲۰ ماه باشد.');
 const totalHeld=(s.held[p]||0)+(s.partnerHeld?.[p]||0);
 valid(Number.isSafeInteger(deposit)&&deposit>=0&&(renew||deposit>=totalHeld),'مبلغ ودیعه را در مقایسه با ماندهٔ ملک بررسی کنید.');
 valid(e.inArrears==null||typeof e.inArrears==='boolean','زمان دریافت اجاره معتبر نیست.');
 const payments=schedule(start,term,amount,e.inArrears?1:0),end=dueAt({start},term);
 if(renew){
   valid(l.tenant===tenant,'تمدید فقط برای همان مستأجر است.');
   valid(monthIndex(start)>monthIndex(l.end)||monthIndex(start)===monthIndex(l.end)&&start.d>=l.end.d,'شروع تمدید با قرارداد قبلی هم‌پوشانی دارد.');
   const prev=l.schedule.at(-1).date;
   valid(monthIndex(payments[0].date)>monthIndex(prev)||monthIndex(payments[0].date)===monthIndex(prev)&&payments[0].date.d>prev.d,'سررسید تمدید با دورهٔ قبلی هم‌پوشانی دارد.');
 }
 const list=[...(l?.schedule||[]),...payments];
 valid(list.length<=1200&&Number.isSafeInteger(list.reduce((n,x)=>n+x.amount,0)),'مجموع قراردادها از حد مجاز بیشتر است.');
 const periods=[...(l?.periods||[]),{id:e.id,start,end,term,amount,deposit,inArrears:!!e.inArrears}];
 s.leases[p]={id:e.id,monthly:amount,term:list.length,start:{...start},tenant,tenantId:e.tenantId||l?.tenantId||'',note:e.note!==undefined?String(e.note).trim().slice(0,200):(l?.note||''),deposit,paid:l?.paid||0,schedule:list,periods,end,allocations:{...(l?.allocations||{})}};
}
function addLoan(s,e){
 const {start:t,term,name,amount,principal=null}=e;
 validateTitle(name,Object.fromEntries(Object.entries(s.loans).map(([k,l])=>[k,l.name])));
 valid(t&&natural(t.y)&&t.y>=1300&&t.y<1500&&natural(t.m)&&t.m<=12&&natural(t.d)&&t.d<=days(t.y,t.m),'تاریخ سررسید معتبر نیست.');
 valid(natural(term)&&term<=600,'تعداد اقساط باید بین ۱ و ۶۰۰ باشد.');
 let list;
 if(e.installments!==undefined){
   valid(Array.isArray(e.installments)&&e.installments.length===term,'تعداد سررسیدها با برنامه برابر نیست.');
   let last=0;
   list=Array.from(e.installments,(d,i)=>{
     const x=d?.date;
     valid(x&&natural(x.y)&&x.y>=1300&&x.y<1500&&natural(x.m)&&x.m<=12&&natural(x.d)&&x.d<=days(x.y,x.m)&&natural(d.amount),'تاریخ یا مبلغ قسط معتبر نیست.');
     const key=x.y*10000+x.m*100+x.d;
     valid(key>last&&(i||key===t.y*10000+t.m*100+t.d&&d.amount===amount),'ترتیب یا اولین سررسید اقساط معتبر نیست.');
     last=key;
     return {date:{...x},amount:d.amount,paid:0};
   });
 }else list=schedule(t,term,amount);
 const total=list.reduce((n,d)=>n+d.amount,0);
 valid(natural(total),'جمع اقساط معتبر نیست.');
 valid(principal===null||natural(principal)&&principal<=total,'اصل وام را از روی ماندهٔ بانک وارد کنید. مبلغ از جمع اقساط بیشتر است.');
 s.loans[e.id]={name,term,monthly:amount,start:{...t},paid:0,principal,id:e.id,schedule:list,variable:!!e.installments};
 if(e.lender!==undefined||e.contractNo!==undefined||e.note!==undefined||e.paidBeforeCount!==undefined||e.defaultInterest!==undefined||e.defaultAccount!==undefined||e.rateBps!==undefined){
  valid((e.lender===undefined||typeof e.lender==='string'&&e.lender.length<=48)&&
   (e.contractNo===undefined||typeof e.contractNo==='string'&&e.contractNo.length<=48)&&
   (e.paidBeforeCount===undefined||Number.isSafeInteger(e.paidBeforeCount)&&e.paidBeforeCount>=0&&e.paidBeforeCount<=600)&&
   (e.defaultInterest===undefined||Number.isSafeInteger(e.defaultInterest)&&e.defaultInterest>=0&&e.defaultInterest<=amount)&&
   (e.defaultAccount===undefined||e.defaultAccount===''||Object.hasOwn(s.accounts,e.defaultAccount))&&
   (e.rateBps===undefined||Number.isSafeInteger(e.rateBps)&&e.rateBps>=0&&e.rateBps<=100000),'مشخصات تکمیلی وام معتبر نیست.');
  s.loanMeta??={};
  s.loanMeta[e.id]={lender:(e.lender||'').trim(),contractNo:(e.contractNo||'').trim(),note:(e.note||'').trim().slice(0,200),paidBeforeCount:e.paidBeforeCount||0,defaultAccount:e.defaultAccount||'',...(e.defaultInterest?{defaultInterest:e.defaultInterest}:{}),...(e.rateBps?{rateBps:e.rateBps}:{})};
 }
}
function repeatedPayment(rows,event){
 const t=localDay(event.effective??event.at);
 return rows.find(r=>{
   if(r.kind!=='payment'||r.loan!==event.loan||r.amount!==event.amount||r.account!==event.account)return false;
   const d=localDay(r.at);
   return t.y===d.y&&t.m===d.m&&t.d===d.d;
 });
}
function payLoan(s,e){
 const l=s.loans[e.loan];
 valid(Object.hasOwn(s.loans,e.loan),'این پرداخت به وامی در دفتر نیاز دارد.');
 valid(e.paidBefore==null||e.paidBefore===l.paid,'پرداخت بعدی به این قسط وابسته است. ابتدا پرداخت‌های بعدی را بررسی کنید.');
 valid(e.excessMode===undefined||['next','end','single'].includes(e.excessMode),'روش تخصیص مازاد معتبر نیست.');
 const before=period(l),amount=e.amount;
 if(e.settleEarly===true){
  valid(before.left>0,'این وام قبلاً تسویه شده است.');
  let principal=e.part??null;
  if(l.principal!==null){
   valid(amount>=l.principal,'مبلغ تسویهٔ نهایی کمتر از ماندهٔ اصل وام است؛ ابتدا ماندهٔ اصل را با بانک تطبیق دهید.');
   valid(principal===null||principal===l.principal,'در تسویهٔ نهایی، کل ماندهٔ اصل وام تسویه می‌شود.');
   principal=l.principal;
   l.principal=0;
  }else{
   valid(principal===null,'برای این وام ماندهٔ اصل ثبت نشده است.');
  }
  const idx=e.dueIndex??before.index;
  const order=[];
  for(let i=idx;i<l.schedule.length;i++)if(l.schedule[i].paid<l.schedule[i].amount)order.push(i);
  for(let i=0;i<idx;i++)if(l.schedule[i].paid<l.schedule[i].amount)order.push(i);
  let rest=amount;
  const parts=[];
  for(const i of order){
   const item=l.schedule[i],rem=item.amount-item.paid;
   if(rest>0){
    const a=Math.min(rest,rem);
    item.paid+=a;rest-=a;
    if(item.paid<item.amount)item.amount=item.paid;
    parts.push({index:i,amount:a});
   }else{
    item.amount=item.paid;
   }
  }
  if(rest>0&&parts.length){
   const last=parts.at(-1),target=l.schedule[last.index];
   target.amount+=rest;target.paid+=rest;last.amount+=rest;rest=0;
  }
  l.schedule=l.schedule.filter(d=>d.amount>0);
  const forgiven=Math.max(0,before.left-amount);
  l.paid+=amount;l.term=l.schedule.length;l.variable=true;l.settledEarly=true;l.forgiven=forgiven;
  return {part:principal,interest:principal===null?null:amount-principal,first:parts[0].index+1,last:parts.at(-1).index+1,parts,mode:'settleEarly',forgiven};
 }
 const idx=e.dueIndex??before.index;
 const chosen=l.schedule[idx];
 valid(Number.isInteger(idx)&&idx>=0&&idx<l.schedule.length&&chosen&&Number.isSafeInteger(chosen.amount)&&chosen.paid<chosen.amount,'قسط انتخابی تسویه شده یا معتبر نیست.');
 const multiSel=Array.isArray(e.dueIndices)&&e.dueIndices.length>1?e.dueIndices:null;
 if(multiSel){
  valid(new Set(multiSel).size===multiSel.length,'اقساط انتخابی تکراری است.');
  valid(multiSel[0]===idx&&multiSel.every(i=>Number.isInteger(i)&&i>=0&&i<l.schedule.length&&l.schedule[i].paid<l.schedule[i].amount),'یکی از اقساط انتخابی تسویه شده یا نامعتبر است.');
 }
 const curRem=multiSel?multiSel.reduce((n,i)=>n+(l.schedule[i].amount-l.schedule[i].paid),0):(chosen.amount-chosen.paid);
 const mode=amount<=curRem?(multiSel?'selected':'exact'):(e.excessMode||(e.coverNext===true?'next':''));
 valid(mode!=='','برای تخصیص مازاد پرداخت، روش تخصیص را انتخاب کنید.');
 if(mode!=='single')valid(amount<=before.left,'مبلغ از مجموع اقساط باقی‌مانده بیشتر است.');
 const remaining=mode==='single'?(before.left-curRem):(before.left-amount);
 let principal=e.part??null;
 if(l.principal!==null){
  if(remaining===0){valid(principal===null||principal===l.principal,'اصل قسط آخر با ماندهٔ اصل هم‌خوان نیست.');principal=l.principal;}
  else if(before.left===l.principal){
   if(mode!=='single'){valid(principal===null||principal===amount,'اصل ثبت‌شده با برنامه هم‌خوان نیست.');principal=amount;}
   else if(principal===null)principal=Math.min(l.principal,curRem);
  }
  valid(principal!==null,'سهم اصل را طبق اعلام بانک وارد کنید.');
  valid(Number.isSafeInteger(principal)&&principal>=0&&principal<=amount&&principal<=l.principal&&l.principal-principal<=remaining,'سهم اصل با ماندهٔ وام و مبلغ پرداخت سازگار نیست.');
  l.principal-=principal;
 }else{
  valid(principal===null,'برای این وام ماندهٔ اصل ثبت نشده است.');
  if(!remaining)l.principal=0;
 }
 let parts;
 if(multiSel){
  parts=[];let rest=amount;
  const selSet=new Set(multiSel);
  for(const i of multiSel){
   if(rest<=0)break;
   const item=l.schedule[i],a=Math.min(rest,item.amount-item.paid);
   if(!a)continue;
   item.paid+=a;rest-=a;parts.push({index:i,amount:a});
  }
  if(rest>0){
   if(mode==='single'){
    const lastIdx=multiSel.at(-1),target=l.schedule[lastIdx];
    target.amount+=rest;valid(Number.isSafeInteger(target.amount),'مبلغ قسط بیش از حد مجاز است.');
    target.paid+=rest;l.variable=true;
    const ex=parts.find(p=>p.index===lastIdx);
    if(ex)ex.amount+=rest;else parts.push({index:lastIdx,amount:rest});
    rest=0;
   }else if(mode==='end'){
    for(let i=l.schedule.length-1;i>=0&&rest>0;i--){
     if(selSet.has(i))continue;
     const item=l.schedule[i],a=Math.min(rest,item.amount-item.paid);
     if(!a)continue;
     item.paid+=a;rest-=a;parts.push({index:i,amount:a});
    }
   }else{
    for(let i=idx;i<l.schedule.length&&rest>0;i++){
     if(selSet.has(i))continue;
     const item=l.schedule[i],a=Math.min(rest,item.amount-item.paid);
     if(!a)continue;
     item.paid+=a;rest-=a;parts.push({index:i,amount:a});
    }
    for(let i=0;i<idx&&rest>0;i++){
     if(selSet.has(i))continue;
     const item=l.schedule[i],a=Math.min(rest,item.amount-item.paid);
     if(!a)continue;
     item.paid+=a;rest-=a;parts.push({index:i,amount:a});
    }
   }
  }
  valid(!rest,'مبلغ بیشتر از ماندهٔ اقساط باقی‌مانده است.');
  l.paid+=amount;
 }else if(mode==='single'){
  const extra=amount-curRem;
  chosen.amount+=extra;valid(Number.isSafeInteger(chosen.amount),'مبلغ قسط بیش از حد مجاز است.');
  chosen.paid+=amount;l.paid+=amount;l.variable=true;
  parts=[{index:idx,amount}];
 }else if(mode==='end'){
  parts=[];
  const a0=Math.min(amount,curRem);
  chosen.paid+=a0;parts.push({index:idx,amount:a0});
  let rest=amount-a0;
  for(let i=l.schedule.length-1;i>=0&&rest>0;i--){
   if(i===idx)continue;
   const item=l.schedule[i],a=Math.min(rest,item.amount-item.paid);
   if(!a)continue;
   item.paid+=a;rest-=a;parts.push({index:i,amount:a});
  }
  valid(!rest,'مبلغ بیشتر از ماندهٔ اقساط باقی‌مانده است.');
  l.paid+=amount;
 }else{
  parts=[];let rest=amount;
  for(let i=idx;i<l.schedule.length&&rest>0;i++){
   const item=l.schedule[i],a=Math.min(rest,item.amount-item.paid);
   if(!a)continue;
   item.paid+=a;rest-=a;parts.push({index:i,amount:a});
  }
  for(let i=0;i<idx&&rest>0;i++){
   const item=l.schedule[i],a=Math.min(rest,item.amount-item.paid);
   if(!a)continue;
   item.paid+=a;rest-=a;parts.push({index:i,amount:a});
  }
  valid(!rest,'مبلغ بیشتر از ماندهٔ اقساط باقی‌مانده است.');
  l.paid+=amount;
 }
 return {part:principal,interest:principal===null?null:amount-principal,first:parts[0].index+1,last:parts.at(-1).index+1,parts,mode};
}
function available(s,c,loc){
 const units=loc===undefined?s.qty[c]:s.stock[loc][c];
 return units-Object.values(s.orders).filter(o=>o.currency===c&&o.side==='sell'&&!o.delivered&&(loc===undefined||loc===o.loc)).reduce((n,o)=>n+o.quantity,0);
}
function apply(s,e,deferred=false){
 const {kind:k,currency:c,property:p,account:a,amount:m,quantity:q,fee=0}=e;
 const zeroOk=['locationConfig','orderMeta','placeMeta','leaseMeta','tenantRecord','propertyConfig','chequeMeta','rentTarget','fxCount','budget','accountMeta','categoryConfig','recurringSkip','loanMeta','smsRule','wealthPlan'].includes(k)||(k==='recurring'&&e.deleted===true)||(['lease','renewal'].includes(k)&&natural(e.deposit));
 valid(Object.hasOwn(types,k)&&(natural(m)||zeroOk&&m===0||bankAmount(k,m)&&(m>0||['newAccount','propertyMirror','mergeAccount'].includes(k)&&m===0)),'مبلغ را درست وارد کنید.');
 if(s.propertyMirror)valid(a!==s.propertyMirror&&e.to!==s.propertyMirror,'این حساب نمایندهٔ ارزش ملک است. حساب بانکی واقعی را انتخاب کنید.');
 if(!deferred&&!e.external&&!['locationConfig','orderMeta','placeMeta','leaseMeta','tenantRecord','propertyConfig','chequeMeta','rentTarget','categoryConfig','recurring','recurringSkip','loanMeta','smsRule','wealthPlan','chequeLink','fxCount','cheque','chequeState','budget','closeLease','fxStart','fxSpend','fxSwap','priorFx','priorRent','priorDeposit','fxMark','custody','relocate','order','deliver','renewal','rate','mark','lease','newAccount','newPlace','loan','balanceCheck'].includes(k))valid(Object.hasOwn(s.accounts,a),'حساب موجود نیست. ابتدا ثبت‌های وابسته را بررسی کنید.');
 if(e.partnerParts!==undefined)valid(k==='payPartner'&&Array.isArray(e.partnerParts));
 if(estate.includes(k)||['payPartner','closeLease','placeMeta','leaseMeta','chequeMeta','rentTarget'].includes(k))valid(Object.hasOwn(s.places,p),'ملک را انتخاب کنید.');
 if(fx.includes(k))valid(Object.hasOwn(names,c),'ارز را انتخاب کنید.');
 valid(Number.isSafeInteger(fee)&&fee>=0);
 if(['order','buy','sell'].includes(k))valid(Object.keys(s.locations).length?Object.hasOwn(s.locations,e.loc)&&typeof e.loc==='string':e.loc===undefined,'محل نگهداری ارز را بررسی کنید.');
 const prev=totals(s);let flow=0,expense=0,income=0,gain=0,openingDelta=0,allocation=null,rentParts=null;
 switch(k){
 // A sealed source journal separates bank movements from their non-cash
 // counterparts. Historical running balances may be negative within the snapshot.
 case 'budget':{
   valid((e.month===0||Number.isInteger(e.month)&&e.month>=1300*12&&e.month<1500*12)&&typeof e.category==='string'&&e.category.trim()&&e.category.length<=80,'دسته یا ماه معتبر نیست.');
   valid(Number.isSafeInteger(m)&&m>=0,'سقف بودجه معتبر نیست.');
   if(e.month===0){
     s.defaultBudgets??={};
     if(m===0)delete s.defaultBudgets[e.category];
     else s.defaultBudgets[e.category]=m;
   }else{
     const bk=JSON.stringify([e.month,e.category]);
     s.budgets??={};
     if(m===0){
       delete s.budgets[bk];
       s.clearedBudgets??={};s.clearedBudgets[bk]=true;
     }else{
       s.budgets[bk]=m;
       if(s.clearedBudgets)delete s.clearedBudgets[bk];
     }
   }
   break;
 }
 case 'accountMeta':{
   valid(Object.hasOwn(s.accounts,a),'حساب پیدا نشد.');
   if(e.name!==undefined&&e.name!==s.accounts[a]){
     const others=Object.fromEntries(Object.entries(s.accounts).filter(([id])=>id!==a));
     validateTitle(e.name,others);
     s.accounts[a]=e.name.trim();
   }
   if(e.role!==undefined){
     valid(['bank','investment'].includes(e.role),'نوع حساب معتبر نیست.');
     if(e.role==='investment'){s.investments??={};s.investments[a]=true}
     else if(s.investments)delete s.investments[a];
   }
   if(e.archived!==undefined){
     valid(typeof e.archived==='boolean');
     s.archivedAccounts??={};
     if(e.archived)s.archivedAccounts[a]=true;
     else delete s.archivedAccounts[a];
   }
   const patch=checkAccountMeta(e);
   if(Object.keys(patch).length){
     s.accountMeta??={};
     s.accountMeta[a]={...(s.accountMeta[a]||{}),...patch};
   }
   break;
 }
 case 'balanceAdjust':{
   valid(['income','expense'].includes(e.direction),'جهت اصلاح مانده معتبر نیست.');
   valid(e.reason===undefined||['opening','operating'].includes(e.reason),'نوع اصلاح مانده معتبر نیست.');
   flow=e.direction==='income'?m:-m;
   if(e.reason==='operating'){if(flow>0)income=m;else expense=m}
   else openingDelta=flow;
   break;
 }
 case 'mergeAccount':{
   valid(Object.hasOwn(s.accounts,e.to)&&e.to!==a,'دو حساب متفاوت انتخاب کنید.');
   valid(!s.mergedAccounts?.[a]&&!s.mergedAccounts?.[e.to],'یکی از حساب‌ها قبلاً ادغام شده است.');
   valid(s.cash[a]===m&&m>=0,'مبلغ ادغام باید با ماندهٔ حساب مبدأ برابر باشد.');
   s.cash[e.to]=cashAdd(s.cash[e.to],m);
   flow=-m;
   s.mergedAccounts??={};s.mergedAccounts[a]=e.to;
   s.archivedAccounts??={};s.archivedAccounts[a]=true;
   break;
 }
 case 'categoryConfig':{
   valid(['income','expense'].includes(e.direction)&&typeof e.catId==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(e.catId),'مشخصات دسته‌بندی معتبر نیست.');
   s.categories??={income:{},expense:{}};
   s.categoryRenames??={income:{},expense:{}};
   if(e.deleted===true){delete s.categories[e.direction][e.catId];break}
   valid(typeof e.name==='string'&&e.name.trim().length>0&&e.name.trim().length<=40,'نام دسته را بین ۱ تا ۴۰ نویسه وارد کنید.');
   const name=e.name.trim();
   valid(e.icon===undefined||typeof e.icon==='string'&&e.icon.length<=32);
   valid(e.color===undefined||typeof e.color==='string'&&(!e.color||/^#[0-9a-fA-F]{6}$/.test(e.color)));
   if(e.previousName&&typeof e.previousName==='string'&&e.previousName.trim()&&e.previousName.trim()!==name){
     const prevName=e.previousName.trim();
     for(const [oldKey,mapped] of Object.entries(s.categoryRenames[e.direction])){
       if(mapped===prevName)s.categoryRenames[e.direction][oldKey]=name;
     }
     s.categoryRenames[e.direction][prevName]=name;
   }
   s.categories[e.direction][e.catId]={id:e.catId,name,icon:e.icon||'more',color:e.color||'#284fd7',active:e.active!==false};
   break;
 }
 case 'recurring':{
   valid(typeof e.ruleId==='string'&&/^[a-zA-Z0-9_-]{1,96}$/.test(e.ruleId),'شناسهٔ تراکنش تکراری معتبر نیست.');
   s.recurring??={};
   if(e.deleted===true){delete s.recurring[e.ruleId];break}
   valid(['income','expense'].includes(e.direction)&&typeof e.name==='string'&&e.name.trim().length>0&&e.name.trim().length<=48,'نام یا نوع تراکنش تکراری معتبر نیست.');
   valid(Number.isInteger(e.day)&&e.day>=1&&e.day<=31,'روز سررسید باید بین ۱ و ۳۱ باشد.');
   valid(m>0,'مبلغ تراکنش تکراری باید بزرگ‌تر از صفر باشد.');
   if(e.account)valid(Object.hasOwn(s.accounts,e.account),'حساب تراکنش تکراری موجود نیست.');
   s.recurring[e.ruleId]={id:e.ruleId,name:e.name.trim(),direction:e.direction,amount:m,day:e.day,account:e.account||'',category:(e.category||'').trim().slice(0,40),note:(e.note||'').trim().slice(0,72),active:e.active!==false};
   break;
 }
 case 'recurringSkip':{
   valid(typeof e.ruleId==='string'&&Object.hasOwn(s.recurring||{},e.ruleId),'تراکنش تکراری پیدا نشد.');
   valid(Number.isInteger(e.month)&&e.month>=1300*12&&e.month<1500*12,'ماه معتبر نیست.');
   s.recurringDone??={};
   (s.recurringDone[e.ruleId]??={})[e.month]='skipped';
   break;
 }
 case 'loanMeta':{
   const l=s.loans[e.loan];
   valid(Object.hasOwn(s.loans,e.loan),'وام پیدا نشد.');
   if(e.name!==undefined&&e.name!==l.name){
     const others=Object.fromEntries(Object.entries(s.loans).filter(([id])=>id!==e.loan).map(([id,x])=>[id,x.name]));
     validateTitle(e.name,others);
     l.name=e.name.trim();
   }
   if(e.term!==undefined||e.installments!==undefined){
     const targetLen=e.term!==undefined?e.term:l.schedule.length;
     valid(natural(targetLen)&&targetLen<=600,'تعداد اقساط باید بین ۱ و ۶۰۰ باشد.');
     valid(!l.schedule.slice(targetLen).some(d=>d.paid>0),'نمی‌توان قسط دارای پرداخت ثبت‌شده را حذف کرد؛ ابتدا پرداخت آن را بررسی کنید.');
     const copy=l.schedule.slice(0,targetLen).map(d=>({date:{...d.date},amount:d.amount,paid:d.paid}));
     while(copy.length<targetLen){
       const baseDate=copy.at(-1).date;
       const mIdx=monthIndex(baseDate)+1,yy=Math.floor(mIdx/12),mm=mIdx%12+1;
       copy.push({date:{y:yy,m:mm,d:Math.min(days(yy,mm),l.start.d||baseDate.d)},amount:(e.amount&&natural(e.amount))?e.amount:l.monthly,paid:0});
     }
     if(e.installments!==undefined){
       valid(Array.isArray(e.installments)&&e.installments.length>0,'تغییرات جدول اقساط معتبر نیست.');
       for(const patch of e.installments){
         valid(patch&&Number.isInteger(patch.index)&&patch.index>=0&&patch.index<copy.length,'ردیف قسط نامعتبر است.');
         const x=patch.date;
         valid(x&&natural(x.y)&&x.y>=1300&&x.y<1500&&natural(x.m)&&x.m<=12&&natural(x.d)&&x.d<=days(x.y,x.m)&&natural(patch.amount),'تاریخ یا مبلغ قسط معتبر نیست.');
         valid(patch.amount>=copy[patch.index].paid,'مبلغ قسط نمی‌تواند کمتر از مبلغ پرداخت‌شده باشد.');
         copy[patch.index]={date:{...x},amount:patch.amount,paid:copy[patch.index].paid};
       }
     }
     let lastKey=0;
     for(const item of copy){
       const key=item.date.y*10000+item.date.m*100+item.date.d;
       valid(key>lastKey,'ترتیب تاریخ سررسید اقساط باید صعودی باشد.');
       lastKey=key;
     }
     const newLeft=copy.reduce((n,d)=>n+(d.amount-d.paid),0);
     valid(l.principal===null||l.principal<=newLeft,'جمع اقساط مانده نمی‌تواند کمتر از ماندهٔ اصل وام باشد.');
     l.schedule=copy;l.term=copy.length;
     if(e.amount&&natural(e.amount))l.monthly=e.amount;
     l.start={...copy[0].date};l.variable=true;
   }
   s.loanMeta??={};
   const prevMeta=s.loanMeta[e.loan]||{lender:'',contractNo:'',note:'',paidBeforeCount:0,defaultAccount:''};
   if(e.defaultInterest!==undefined)valid(Number.isSafeInteger(e.defaultInterest)&&e.defaultInterest>=0,'سود/کارمزد پیش‌فرض معتبر نیست.');
   if(e.defaultAccount!==undefined)valid(e.defaultAccount===''||Object.hasOwn(s.accounts,e.defaultAccount),'حساب پیش‌فرض پرداخت موجود نیست.');
   if(e.rateBps!==undefined)valid(Number.isSafeInteger(e.rateBps)&&e.rateBps>=0&&e.rateBps<=100000,'نرخ سود سالانه معتبر نیست.');
   const defInt=e.defaultInterest!==undefined?e.defaultInterest:(prevMeta.defaultInterest||0);
   const rateBps=e.rateBps!==undefined?e.rateBps:(prevMeta.rateBps||0);
   s.loanMeta[e.loan]={
     lender:e.lender!==undefined?String(e.lender).trim().slice(0,48):prevMeta.lender,
     contractNo:e.contractNo!==undefined?String(e.contractNo).trim().slice(0,48):prevMeta.contractNo,
     note:e.note!==undefined?String(e.note).trim().slice(0,200):prevMeta.note,
     paidBeforeCount:e.paidBeforeCount!==undefined?(valid(Number.isSafeInteger(e.paidBeforeCount)&&e.paidBeforeCount>=0&&e.paidBeforeCount<=600),e.paidBeforeCount):prevMeta.paidBeforeCount,
     defaultAccount:e.defaultAccount!==undefined?e.defaultAccount:(prevMeta.defaultAccount||''),
     ...(defInt?{defaultInterest:defInt}:{}),
     ...(rateBps?{rateBps}:{})
   };
   break;
 }
 case 'smsRule':{
   valid(typeof e.ruleId==='string'&&/^[a-zA-Z0-9_-]{1,96}$/.test(e.ruleId),'شناسهٔ قاعده معتبر نیست.');
   s.smsRules??={};
   if(e.deleted===true){delete s.smsRules[e.ruleId];break}
   valid(typeof e.keyword==='string'&&e.keyword.trim().length>0&&e.keyword.trim().length<=60,'کلیدواژهٔ پیامک معتبر نیست.');
   valid(['income','expense','any'].includes(e.direction||'any'),'جهت تراکنش قاعده معتبر نیست.');
   valid(typeof e.category==='string'&&e.category.trim().length>0&&e.category.trim().length<=40,'دستهٔ قاعده معتبر نیست.');
   if(e.account)valid(Object.hasOwn(s.accounts,e.account),'حساب قاعده موجود نیست.');
   s.smsRules[e.ruleId]={id:e.ruleId,keyword:e.keyword.trim(),direction:e.direction||'any',category:e.category.trim(),account:e.account||'',active:e.active!==false};
   break;
 }
 case 'wealthPlan':{
   s.wealthConfig??={monthlyLiving:null,manualQuotes:{}};
   if(e.monthlyLiving!==undefined){
     valid(e.monthlyLiving===null||Number.isSafeInteger(e.monthlyLiving)&&e.monthlyLiving>=0,'هزینهٔ ماهانهٔ سناریو معتبر نیست.');
     s.wealthConfig.monthlyLiving=e.monthlyLiving;
   }
   if(e.manualQuote!==undefined){
     const mq=e.manualQuote;
     valid(mq&&typeof mq.code==='string'&&assetCodes.includes(mq.code)&&typeof mq.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(mq.day),'مشخصات نرخ دستی معتبر نیست.');
     if(mq.price===null||mq.price===0)delete s.wealthConfig.manualQuotes[mq.code];
     else{
       valid(Number.isFinite(mq.price)&&mq.price>0&&mq.price<1e14,'مبلغ نرخ دستی معتبر نیست.');
       s.wealthConfig.manualQuotes[mq.code]={code:mq.code,price:mq.price,day:mq.day,at:e.at};
     }
   }
   break;
 }
 case 'cheque':{
   valid(Object.hasOwn(s.leases,p)&&s.leases[p].id===e.lease&&['rent','guarantee'].includes(e.purpose)&&natural(e.due)&&e.due<=8640000000000000,'مشخصات چک صحیح نیست.');
   valid(e.bank===undefined||typeof e.bank==='string'&&e.bank.length<=48,'نام بانک چک معتبر نیست.');
   valid((e.purpose==='rent'?['pending','bounced']:['held','returned']).includes(e.status));
   s.cheques??={};s.cheques[e.id]={...e};break;
 }
 case 'chequeMeta':{
   const ch=s.cheques?.[e.cheque];
   valid(ch&&ch.property===p,'چک پیدا نشد.');
   if(e.bank!==undefined){valid(typeof e.bank==='string'&&e.bank.length<=48,'نام بانک چک معتبر نیست.');ch.bank=e.bank.trim()}
   if(e.note!==undefined){valid(typeof e.note==='string'&&e.note.length<=72,'شماره یا یادداشت چک طولانی است.');ch.note=e.note.trim()}
   if(e.due!==undefined||e.chequeAmount!==undefined||e.purpose!==undefined){
     valid(ch.status!=='cleared','برای تغییر مبلغ، سررسید یا نوع چک وصول‌شده، ابتدا وصول آن را برگردانید.');
     if(e.due!==undefined){valid(natural(e.due)&&e.due<=8640000000000000,'تاریخ سررسید چک معتبر نیست.');ch.due=e.due}
     if(e.chequeAmount!==undefined){valid(natural(e.chequeAmount),'مبلغ چک معتبر نیست.');ch.amount=e.chequeAmount}
     if(e.purpose!==undefined&&e.purpose!==ch.purpose){
       valid(['rent','guarantee'].includes(e.purpose),'نوع چک معتبر نیست.');
       ch.purpose=e.purpose;ch.status=e.purpose==='rent'?'pending':'held';
     }
   }
   break;
 }
 case 'placeMeta':{
   if(e.name!==undefined&&e.name!==s.places[p]){
     const others=Object.fromEntries(Object.entries(s.places).filter(([id])=>id!==p));
     validateTitle(e.name,others);
     s.places[p]=e.name.trim();
   }
   if(e.type!==undefined){valid(Object.hasOwn(propertyTypes,e.type),'نوع ملک معتبر نیست.');s.propertyTypes[p]=e.type}
   const patch=checkPlaceFields(e);
   s.placeMeta??={};s.fullValue??={};
   const meta={...(s.placeMeta[p]||{}),...patch};
   if(meta.mode==='sold')meta.excludeWealth=true;
   if(e.owner!==undefined){
     const o=e.owner;
     valid(o&&Number.isFinite(o.share)&&o.share>0&&o.share<=100,'درصد سهم مالکیت معتبر نیست.');
     if(o.share===100){
       valid(!(s.partnerDue[p])&&!(s.costDue?.[p]),'ابتدا ماندهٔ تسویه با شریک را صفر کنید.');
       delete s.owners[p];
       (meta.ownerHistory??=[]).push({at:e.at,owner:{share:100}});
     }else{
       valid(typeof o.partner==='string'&&o.partner.trim()&&o.partner.length<=48,'نام شریک را وارد کنید.');
       valid(o.collector===undefined||['me','partner'].includes(o.collector),'دریافت‌کنندهٔ اجاره معتبر نیست.');
       const total=o.total!==undefined?o.total:(s.fullValue[p]||s.owners[p]?.total||s.value[p]);
       valid(natural(total),'ارزش کل ملک معتبر نیست.');
       s.fullValue[p]=total;
       s.owners[p]={share:o.share,partner:o.partner.trim(),total,...(o.collector==='partner'?{collector:'partner'}:{})};
       s.partnerDue[p]??=0;
       (meta.ownerHistory??=[]).push({at:e.at,owner:{...s.owners[p]}});
     }
   }
   s.placeMeta[p]=meta;
   const fullVal=s.fullValue[p]??(s.owners[p]?.total??s.value[p]);
   s.value[p]=meta.excludeWealth?0:(s.owners[p]?Math.round(fullVal*s.owners[p].share/100):fullVal);
   break;
 }
 case 'leaseMeta':{
   const lease=s.leases[p];
   valid(lease&&lease.id===e.lease,'قرارداد فعال پیدا نشد.');
   if(e.tenant!==undefined){valid(typeof e.tenant==='string'&&e.tenant.trim()&&e.tenant.length<=48,'نام مستأجر معتبر نیست.');lease.tenant=e.tenant.trim()}
   if(e.tenantId!==undefined){valid(typeof e.tenantId==='string'&&(!e.tenantId||/^[a-zA-Z0-9_-]{1,96}$/.test(e.tenantId)));lease.tenantId=e.tenantId}
   if(e.note!==undefined){valid(typeof e.note==='string'&&e.note.length<=200);lease.note=e.note.trim()}
   if(e.deposit!==undefined){
     const totalHeld=(s.held[p]||0)+(s.partnerHeld?.[p]||0);
     valid(Number.isSafeInteger(e.deposit)&&e.deposit>=totalHeld,'ودیعهٔ توافقی نمی‌تواند کمتر از ودیعهٔ دریافت‌شده باشد.');
     lease.deposit=e.deposit;
     if(lease.periods.length)lease.periods.at(-1).deposit=e.deposit;
   }
   if(e.monthlyRent!==undefined){
     valid(Number.isSafeInteger(e.monthlyRent)&&(e.monthlyRent>0||e.monthlyRent===0&&lease.deposit>0),'اجارهٔ ماهانه معتبر نیست.');
     const lastLen=lease.periods.at(-1)?.term||0;
     const startIdx=Math.max(0,lease.schedule.length-lastLen);
     for(let i=startIdx;i<lease.schedule.length;i++){
       if(lease.schedule[i].paid===0)lease.schedule[i].amount=e.monthlyRent;
       else valid(lease.schedule[i].paid<=e.monthlyRent,'برای ماهی که پرداخت ثبت شده مبلغ کمتر مجاز نیست.');
     }
     lease.monthly=e.monthlyRent;
     if(lease.periods.length)lease.periods.at(-1).amount=e.monthlyRent;
   }
   if(e.endCount!==undefined){
     valid(Number.isInteger(e.endCount)&&e.endCount>=0&&e.endCount<=lease.schedule.length,'تعداد ماه پایان قرارداد معتبر نیست.');
     valid(lease.schedule.slice(e.endCount).every(d=>d.paid===0),'برای ماه‌های بعد از پایان انتخابی، پرداخت اجاره ثبت شده است.');
     lease.schedule=lease.schedule.slice(0,e.endCount);
     lease.term=e.endCount;
     lease.end=e.endCount>0?dueAt({start:lease.start},e.endCount):{...lease.start};
     lease.endedEarly=true;
   }
   break;
 }
 case 'tenantRecord':{
   valid(typeof e.tenantId==='string'&&/^[a-zA-Z0-9_-]{1,96}$/.test(e.tenantId),'شناسهٔ مستأجر معتبر نیست.');
   s.tenants??={};
   if(e.deleted===true){delete s.tenants[e.tenantId];break}
   valid(typeof e.name==='string'&&e.name.trim().length>0&&e.name.trim().length<=48,'نام مستأجر را وارد کنید.');
   valid(e.phone===undefined||typeof e.phone==='string'&&e.phone.length<=24,'شماره تماس معتبر نیست.');
   valid(e.nationalId===undefined||typeof e.nationalId==='string'&&e.nationalId.length<=16,'کد ملی معتبر نیست.');
   valid(e.note===undefined||typeof e.note==='string'&&e.note.length<=200,'یادداشت مستأجر طولانی است.');
   const name=e.name.trim();
   s.tenants[e.tenantId]={id:e.tenantId,name,phone:(e.phone||'').trim(),nationalId:(e.nationalId||'').trim(),note:(e.note||'').trim()};
   for(const l of Object.values(s.leases))if(l.tenantId===e.tenantId)l.tenant=name;
   break;
 }
 case 'propertyConfig':{
   s.propertyConfig??={remindDays:2,smsTemplate:''};
   if(e.remindDays!==undefined){valid(Number.isInteger(e.remindDays)&&e.remindDays>=0&&e.remindDays<=15,'مهلت یادآوری باید بین ۰ و ۱۵ روز باشد.');s.propertyConfig.remindDays=e.remindDays}
   if(e.smsTemplate!==undefined){valid(typeof e.smsTemplate==='string'&&e.smsTemplate.length<=400,'متن پیامک یادآوری طولانی است.');s.propertyConfig.smsTemplate=e.smsTemplate.trim()}
   break;
 }
 case 'rentTarget':{
   const lease=s.leases[p];
   valid(lease&&lease.id===e.lease,'قرارداد فعال پیدا نشد.');
   const prevParts=lease.allocations?.[e.targetId];
   valid(Array.isArray(prevParts)&&prevParts.length>0,'سابقهٔ تخصیص این اجاره در دسترس نیست.');
   const amt=prevParts.reduce((n,x)=>n+x.amount,0);
   for(const pt of prevParts){
     valid(lease.schedule[pt.index]&&lease.schedule[pt.index].paid>=pt.amount,'عدم تطابق برنامهٔ اجاره.');
     lease.schedule[pt.index].paid-=pt.amount;
   }
   lease.paid-=amt;
   rentParts=allocate(lease,{amount:amt,dueIndex:e.dueIndex});
   lease.allocations[e.targetId]=rentParts.map(x=>({...x}));
   break;
 }
 case 'propertyMirror':
   valid(!s.propertyMirror&&s.investments?.[a]&&s.cash[a]===m&&Object.keys(s.places).length,'حساب نماینده، مبلغ یا پروندهٔ ملک تطبیق ندارد.');
   s.propertyMirror=a;s.cash[a]=0;break;
 case 'chequeState':{
   const ch=s.cheques?.[e.cheque];
   valid(ch&&ch.property===p&&ch.amount===m&&(ch.purpose==='rent'&&['pending','bounced'].includes(ch.status)&&['pending','bounced'].includes(e.status)||ch.purpose==='guarantee'&&ch.status==='held'&&e.status==='returned'),'تغییر وضعیت چک مجاز نیست.');
   ch.status=e.status;break;
 }
 case 'bankRecord':{
   valid(['income','expense'].includes(e.direction)&&['operating','transfer','loan','opening','deposit','rent','pendingReceipt','revaluation','adjustment','excluded'].includes(e.entry));
   if(e.entry==='excluded')break;
   flow=e.direction==='income'?m:-m;
   if(e.entry==='operating'){if(flow>0)income=m;else expense=m}
   break;
 }
 case 'priorFx':{
   valid(Object.hasOwn(names,c)&&natural(q)&&typeof e.loc==='string'&&Object.hasOwn(s.stock,e.loc)&&['buy','spend'].includes(e.direction));
   if(e.payments!==undefined){
     valid(Array.isArray(e.payments)&&e.direction==='buy'&&e.payments.every(x=>x&&natural(x.at)&&x.at<=8640000000000000&&natural(x.amount)&&
       (x.account===undefined||typeof x.account==='string'&&Object.hasOwn(s.accounts,x.account))&&(x.manual===undefined||typeof x.manual==='boolean')));
     valid(e.payments.reduce((n,x)=>cashAdd(n,x.amount),0)===m,'جمع پرداخت‌های قبلی با بهای خرید برابر نیست.');
   }
   const sign=e.direction==='buy'?1:-1;
   if(sign<0){
     valid(q<=available(s,c,e.loc)&&m<=s.basis[c]&&(q===s.qty[c])===(m===s.basis[c]));
     expense=m;
   }
   s.stock[e.loc][c]+=sign*q;s.qty[c]+=sign*q;s.basis[c]+=sign*m;
   valid([s.stock[e.loc][c],s.qty[c],s.basis[c]].every(Number.isSafeInteger));
   break;
 }
 case 'fxCount':
   valid(!a&&Object.hasOwn(names,c)&&Number.isSafeInteger(e.expected)&&e.expected>=0&&typeof e.location==='string'&&e.location.trim()&&e.location.length<=80,'شمارش ارز معتبر نیست.');
   break;
 case 'fxMark':
   valid(['income','expense'].includes(e.direction)&&!e.account&&!e.currency&&!e.property,'مشخصات ارزش‌گذاری قبلی نامعتبر است.');
   break;
 case 'custody':
   valid(!Object.keys(s.locations).length&&!Object.keys(s.orders).length&&!sum(s.qty)&&Array.isArray(e.locations)&&e.locations.length===m&&m>=2,'فهرست محل‌های نگهداری معتبر نیست.');
   for(const loc of e.locations){
     valid(typeof loc.id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(loc.id)&&!Object.hasOwn(Object.prototype,loc.id)&&!Object.hasOwn(s.locations,loc.id),'شناسهٔ محل نگهداری تکراری یا نامعتبر است.');
     validateTitle(loc.name,s.locations);
     s.locations[loc.id]=loc.name;s.stock[loc.id]=emptyFX();
   }
   break;
 case 'relocate':
   valid(Object.hasOwn(names,c)&&[e.from,e.to].every(id=>typeof id==='string'&&Object.hasOwn(s.locations,id))&&e.from!==e.to,'مبدأ و مقصد ارز را بررسی کنید.');
   valid(m<=available(s,c,e.from),'موجودی آزاد محل مبدأ کافی نیست.');
   s.stock[e.from][c]-=m;s.stock[e.to][c]+=m;
   break;
 case 'newAccount':
   validateTitle(e.name,s.accounts);
   valid(!Object.hasOwn(s.accounts,e.id),'حساب تکراری است.');
   if(e.role==='investment'){
     s.investments??={};s.investments[e.id]=true;
   }
   {
     const meta=checkAccountMeta(e);
     if(Object.keys(meta).length){s.accountMeta??={};s.accountMeta[e.id]=meta}
   }
   s.accounts[e.id]=e.name;s.cash[e.id]=m;break;
 case 'investDelta':
   valid(s.investments?.[a]===true&&['income','expense'].includes(e.direction));
   s.cash[a]=cashAdd(s.cash[a],e.direction==='income'?m:-m);
   valid(s.cash[a]>=0);break;
 case 'investMark':
   valid(s.investments?.[a]===true,'حساب سرمایه‌گذاری معتبر نیست.');
   s.cash[a]=m;break;
 case 'newPlace':
   validateTitle(e.name,s.places);
   valid(!Object.hasOwn(s.places,e.id)&&Object.hasOwn(propertyTypes,e.type),'اطلاعات ملک معتبر نیست.');
   s.places[e.id]=e.name;s.propertyTypes[e.id]=e.type;
   if(e.owner!==undefined){
     const owner=e.owner;
     valid(owner&&Number.isFinite(owner.share)&&owner.share>0&&owner.share<100&&natural(owner.total)&&Math.round(owner.total*owner.share/100)===m&&typeof owner.partner==='string'&&owner.partner.trim()&&owner.partner.length<=48,'ارزش سهم ملک یا شریک معتبر نیست.');
     valid(owner.collector===undefined||['me','partner'].includes(owner.collector),'دریافت‌کنندهٔ اجاره معتبر نیست.');
     s.owners[e.id]={...owner};s.partnerDue[e.id]=0;
   }
   if(e.prices!==undefined){
     valid(Array.isArray(e.prices)&&e.prices.length&&e.prices.every((v,i)=>natural(v.at)&&v.at<=8640000000000000&&natural(v.value)&&(!i||v.at>e.prices[i-1].at))&&e.prices.at(-1).value===(e.owner?.total??m),'سوابق ارزش ملک معتبر نیست.');
   }
   {
     const fields=checkPlaceFields(e);
     if(fields.mode==='sold')fields.excludeWealth=true;
     const fullVal=e.owner?.total??m;
     s.fullValue??={};s.fullValue[e.id]=fullVal;
     s.placeMeta??={};
     s.placeMeta[e.id]={
       ...fields,
       appraisals:(e.prices||[{at:e.at,value:fullVal}]).map(v=>({at:v.at,value:v.value,source:v.source||'personal',note:v.note||'',usdRate:v.usdRate||null,goldRate:v.goldRate||null})),
       ownerHistory:e.owner?[{at:e.at,owner:{...e.owner}}]:[]
     };
     s.value[e.id]=fields.excludeWealth?0:m;
   }
   s.held[e.id]=s.rent[e.id]=s.repairs[e.id]=0;break;
 case 'lease':case 'renewal':addLease(s,e);break;
 case 'loan':{
   addLoan(s,e);
   if(e.credit===true){
    valid(Object.hasOwn(s.accounts,a)&&natural(e.principal),'برای واریز وام، حساب و اصل وام را مشخص کنید.');
    valid(fee<e.principal,'کارمزد و کسورات نمی‌تواند برابر یا بیشتر از اصل وام باشد.');
    flow=e.principal-fee;
    expense=fee;
   }else valid(!fee,'کارمزد اولیه فقط هنگام واریز وام جدید ثبت می‌شود.');
   break;
 }
 case 'balanceCheck':{
   const l=s.loans[e.loan];
   valid(Object.hasOwn(s.loans,e.loan),'وام را انتخاب کنید.');
   valid(l.paid===e.paidAtCheck,'پرداخت‌های قبلی تغییر کرده‌اند. ابتدا ثبت ماندهٔ اصل این وام را بررسی کنید.');
   valid(m<=period(l).left,'ماندهٔ اصل از جمع اقساط پرداخت‌نشده بیشتر است.');
   l.principal=m;break;
 }
 case 'payment':
   allocation=payLoan(s,e);flow=-m;expense=allocation.interest??0;break;
 case 'income':
   flow=income=m;
   if(e.recurringId&&Object.hasOwn(s.recurring||{},e.recurringId)&&Number.isInteger(e.recurringMonth)){
     s.recurringDone??={};(s.recurringDone[e.recurringId]??={})[e.recurringMonth]=e.id;
   }
   break;
 case 'expense':
   valid(e.expenseUse===undefined||['current','durable'].includes(e.expenseUse),'نوع هزینه معتبر نیست.');
   flow=-m;expense=m;
   if(e.recurringId&&Object.hasOwn(s.recurring||{},e.recurringId)&&Number.isInteger(e.recurringMonth)){
     s.recurringDone??={};(s.recurringDone[e.recurringId]??={})[e.recurringMonth]=e.id;
   }
   break;
 case 'transfer':valid(Object.hasOwn(s.accounts,e.to)&&e.to!==a,'دو حساب متفاوت انتخاب کنید.');s.cash[e.to]=cashAdd(s.cash[e.to],m);expense=fee;flow=cashAdd(-m,-fee);break;
 case 'priorRent':
 case 'rent':{
   valid(e.method===undefined||['transfer','cash','cheque'].includes(e.method),'روش دریافت معتبر نیست.');
   if(k==='priorRent')valid(Object.hasOwn(s.leases,p)&&e.lease===s.leases[p].id);
   const lease=s.leases[p];
   if(e.lease||lease){
    valid(lease&&e.lease===lease.id,'این پرداخت به قرارداد وابسته است.');
    rentParts=allocate(lease,e);
    (lease.allocations??={})[e.id]=rentParts.map(x=>({...x}));
   }
   if(e.cheque){
    const ch=s.cheques?.[e.cheque];
    valid(ch&&ch.property===p&&lease?.periods.some(period=>period.id===ch.lease)&&ch.purpose==='rent'&&['pending','bounced'].includes(ch.status)&&ch.amount===m,'وصول چک تکراری یا نامعتبر است.');
    ch.status='cleared';ch.payment=e.id;
   }
   s.rent[p]+=m;flow=k==='rent'?m:0;income=s.owners[p]?Math.round(m*s.owners[p].share/100):m;
   if(s.owners[p]?.collector==='partner'){
     valid(e.external===true&&!a,'اجاره را شریک گرفته است. دریافت سهم خود را در تسویه ثبت کنید.');
     s.partnerDue[p]=cashAdd(s.partnerDue[p],-income);
   }else if(s.owners[p])s.partnerDue[p]=cashAdd(s.partnerDue[p],m-income);
   break;
 }
 case 'payPartner':{
   const incoming=e.direction==='in',sign=incoming?-1:1;
   valid(e.direction===undefined||incoming||e.direction==='out','جهت تسویه معتبر نیست.');
   if(e.settlementYear!==undefined)valid(Number.isInteger(e.settlementYear)&&e.settlementYear>=1301&&e.settlementYear<=localDay(e.at).y,'سال تسویه معتبر نیست.');
   const parts=e.partnerParts??[{property:p,amount:m}];
   valid(Array.isArray(parts)&&parts.length&&parts[0]?.property===p&&(!e.partnerParts||e.settlementYear));
   const used=new Set();let total=0;
   for(const part of parts){
     const key=part?.property;
     valid(typeof key==='string'&&Object.hasOwn(s.owners,key)&&!used.has(key)&&natural(part.amount)&&
      Object.hasOwn(s.owners,p)&&(s.owners[key].collector==='partner')===incoming&&s.owners[key].partner.trim()===s.owners[p].partner.trim(),'سهم ملک یا نام شریک در تسویه معتبر نیست.');
     valid(part.amount<=sign*s.partnerDue[key],'مبلغ از ماندهٔ تسویه با شریک بیشتر است.');
     total=cashAdd(total,part.amount);used.add(key);s.partnerDue[key]-=sign*part.amount;
   }
   valid(total===m,'جمع سهم ملک‌ها با مبلغ پرداخت برابر نیست.');
   flow=-sign*m;break;
 }
 case 'closeLease':{
   const lease=s.leases[p];
   valid(lease&&lease.id===e.lease&&m===1,'قرارداد فعال را بررسی کنید.');
   valid(!Object.values(s.cheques||{}).some(x=>x.property===p&&['pending','held','bounced'].includes(x.status)),'ابتدا چک‌های باز ملک را تعیین تکلیف کنید.');
   valid(!s.held[p]&&!(s.partnerHeld?.[p]||0)&&!period(lease).left,'ابتدا اجاره و ودیعه را تسویه کنید.');
   s.closed??={};s.closed[lease.id]={...lease,property:p};
   delete s.leases[p];break;
 }
 case 'repair':{
   const mode=e.shareMode??'mine',owner=s.owners[p];
   valid(['mine','ratio','custom'].includes(mode)&&(!e.costType||['op','cap'].includes(e.costType)));
   const mine=mode==='mine'?m:mode==='ratio'?Math.round(m*(owner?.share??100)/100):e.mine;
   valid(Number.isSafeInteger(mine)&&mine>=0&&mine<=m&&(mine===m||owner),'سهم شخصی را بین صفر و کل پرداخت وارد کنید و شریک را بررسی کنید.');
   if(mine<m){s.costDue??={};s.costDue[p]=cashAdd(s.costDue[p]||0,m-mine)}
   s.repairs[p]+=mine;flow=-m;expense=mine;break;
 }
 case 'recoverCost':
   valid(Object.hasOwn(s.owners,p)&&m<=(s.costDue?.[p]||0),'مبلغ بیشتر از طلب هزینه است.');
   s.costDue[p]-=m;flow=m;break;
 case 'priorDeposit':case 'deposit':
   valid(e.holder===undefined||['me','partner'].includes(e.holder),'طرف نگهدارندهٔ ودیعه معتبر نیست.');
   if(k==='priorDeposit')valid(Object.hasOwn(s.leases,p)&&e.lease===s.leases[p].id);
   valid(!s.leases[p]||(s.held[p]||0)+(s.partnerHeld?.[p]||0)+m<=s.leases[p].deposit,'مجموع دریافتی بیشتر از ودیعهٔ قرارداد است.');
   if(e.holder==='partner'){
     valid(k==='priorDeposit'&&!a||e.external===true&&!a,'ودیعهٔ نزد شریک نباید به حساب بانکی شما وصل شود.');
     s.partnerHeld??={};s.partnerHeld[p]=(s.partnerHeld[p]||0)+m;flow=0;
   }else{s.held[p]+=m;flow=k==='deposit'?m:0}
   break;
 case 'refund':
   valid(e.holder===undefined||['me','partner'].includes(e.holder),'طرف بازگردانندهٔ ودیعه معتبر نیست.');
   if(e.holder==='partner'){
     valid(e.external===true&&!a,'استرداد ودیعهٔ نزد شریک نباید از حساب بانکی شما کسر شود.');
     valid(m<=(s.partnerHeld?.[p]||0),'مبلغ از ودیعهٔ نزد شریک بیشتر است.');
     s.partnerHeld[p]-=m;flow=0;
   }else{
     valid(m<=s.held[p],'مبلغ از ودیعهٔ باقی‌مانده بیشتر است.');
     s.held[p]-=m;flow=-m;
   }
   break;
 case 'mark':
   valid(e.source===undefined||typeof e.source==='string'&&appraisalSources.includes(e.source),'منبع ارزیابی معتبر نیست.');
   valid(e.usdRate==null||natural(e.usdRate),'نرخ دلار معتبر نیست.');
   valid(e.goldRate==null||natural(e.goldRate),'نرخ طلا معتبر نیست.');
   s.fullValue??={};s.fullValue[p]=m;
   if(s.owners[p])s.owners[p].total=m;
   s.value[p]=s.placeMeta?.[p]?.excludeWealth?0:(s.owners[p]?Math.round(m*s.owners[p].share/100):m);
   if(!s.placeMeta?.[p]?.excludeWealth&&s.owners[p])valid(natural(s.value[p]),'ارزش سهم ملک معتبر نیست.');
   s.placeMeta??={};(s.placeMeta[p]??={});
   (s.placeMeta[p].appraisals??=[]).push({id:e.id,at:e.at,value:m,source:e.source||'personal',note:(e.note||'').trim().slice(0,200),usdRate:e.usdRate||null,goldRate:e.goldRate||null});
   break;
 case 'rate':if(e.observed!=null)valid(natural(e.observed)&&e.observed<=e.at+300000);s.rates[c]=m;s.rateDates??={};s.rateDates[c]=e.observed??e.at;break;
 case 'fxStart':case 'fxSpend':case 'fxSwap':{
   valid(Object.hasOwn(names,c)&&natural(q),'مقدار یا نوع ارز نامعتبر است.');
   const multi=Object.keys(s.locations).length>0;
   const checkLoc=id=>valid(multi?typeof id==='string'&&Object.hasOwn(s.locations,id):id===undefined,'محل ارز را بررسی کنید.');
   checkLoc(e.loc);
   function adjust(code,loc,units,cost){
    s.qty[code]+=units;s.basis[code]+=cost;
    if(multi)s.stock[loc][code]+=units;
    valid(Number.isSafeInteger(s.qty[code])&&Number.isSafeInteger(s.basis[code])&&s.basis[code]>=0);
   }
   if(k==='fxStart'){
    adjust(c,e.loc,q,m);
   }else{
    valid(q<=available(s,c,e.loc),'موجودی آزاد ارز کافی نیست.');
    const total=BigInt(s.qty[c]);
    const used=Number((BigInt(s.basis[c])*BigInt(q)+total/2n)/total);
    adjust(c,e.loc,-q,-used);
    if(k==='fxSpend')expense=used;
    else{
     checkLoc(e.destLoc);
     valid(Object.hasOwn(names,e.dest)&&e.dest!==c&&natural(e.received),'ارز مقصد را بررسی کنید.');
     adjust(e.dest,e.destLoc,e.received,used);
    }
   }
   break;
 }
 case 'locationConfig':{
   valid(['add','rename','delete','pref'].includes(e.op),'عملیات محل نگهداری معتبر نیست.');
   if(e.op==='add'){
     valid(typeof e.locId==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(e.locId)&&!Object.hasOwn(Object.prototype,e.locId)&&!Object.hasOwn(s.locations,e.locId),'شناسهٔ محل نگهداری تکراری یا نامعتبر است.');
     validateTitle(e.name,s.locations);
     const first=!Object.keys(s.locations).length;
     s.locations[e.locId]=e.name.trim();
     s.stock[e.locId]=first?{...s.qty}:emptyFX();
     if(first)for(const o of Object.values(s.orders))if(o.loc===undefined)o.loc=e.locId;
   }else if(e.op==='rename'){
     valid(Object.hasOwn(s.locations,e.locId),'محل نگهداری پیدا نشد.');
     const others=Object.fromEntries(Object.entries(s.locations).filter(([id])=>id!==e.locId));
     validateTitle(e.name,others);
     s.locations[e.locId]=e.name.trim();
   }else if(e.op==='delete'){
     valid(Object.hasOwn(s.locations,e.locId),'محل نگهداری پیدا نشد.');
     valid(Object.keys(s.locations).length>1,'حداقل یک محل نگهداری باید باقی بماند.');
     valid(!Object.values(s.stock[e.locId]).some(Boolean)&&!Object.values(s.orders).some(o=>o.loc===e.locId&&!o.delivered),'این محل دارای موجودی یا معاملهٔ باز است و قابل حذف نیست.');
     delete s.locations[e.locId];delete s.stock[e.locId];
     if(s.fxPrefs?.defaultLoc)for(const [code,lid] of Object.entries(s.fxPrefs.defaultLoc))if(lid===e.locId)delete s.fxPrefs.defaultLoc[code];
   }else{
     valid(Object.hasOwn(names,c)&&Object.hasOwn(s.locations,e.locId),'ارز یا محل پیش‌فرض معتبر نیست.');
     (s.fxPrefs??={defaultLoc:{}}).defaultLoc[c]=e.locId;
   }
   break;
 }
 case 'order':{
   valid(Object.hasOwn(names,c)&&natural(q)&&['buy','sell'].includes(e.side),'نوع معامله یا مقدار ارز معتبر نیست.');
   valid(e.party===undefined||typeof e.party==='string'&&e.party.length<=48,'نام طرف معامله طولانی است.');
   valid(e.mkt==null||e.mkt===0||natural(e.mkt),'نرخ بازار معتبر نیست.');
   valid(e.feeInSettlement===undefined||typeof e.feeInSettlement==='boolean','تنظیم کارمزد معتبر نیست.');
   const feeIn=e.feeInSettlement!==false;
   const cost=mul(q,m),total=cost+(feeIn?(e.side==='buy'?fee:-fee):0);
   valid(cost>0&&natural(total)&&!(e.side==='sell'&&fee>=cost),'مبلغ معامله یا کارمزد معتبر نیست.');
   if(e.side==='sell')valid(q<=available(s,c,e.loc),'موجودی آزاد ارز کافی نیست.');
   s.orders[e.id]={id:e.id,loc:e.loc,side:e.side,currency:c,quantity:q,rate:m,fee,feeInSettlement:feeIn,party:(e.party||'').trim(),mkt:e.mkt||0,note:(e.note||'').trim(),total,paid:0,delivered:false,doneAt:null};
   break;
 }
 case 'orderMeta':{
   const o=s.orders[e.order];
   valid(o,'معامله پیدا نشد.');
   if(e.party!==undefined){valid(typeof e.party==='string'&&e.party.length<=48,'نام طرف معامله طولانی است.');o.party=e.party.trim()}
   if(e.mkt!==undefined){valid(e.mkt===null||e.mkt===0||natural(e.mkt),'نرخ بازار معتبر نیست.');o.mkt=e.mkt||0}
   if(e.note!==undefined){valid(typeof e.note==='string'&&e.note.length<=72);o.note=e.note.trim()}
   if(e.loc!==undefined&&e.loc!==o.loc){
     valid(!o.delivered,'پس از تحویل ارز امکان تغییر محل نیست.');
     valid(Object.keys(s.locations).length&&Object.hasOwn(s.locations,e.loc),'محل نگهداری معتبر نیست.');
     if(o.side==='sell')valid(o.quantity<=available(s,o.currency,e.loc),'موجودی آزاد محل جدید کافی نیست.');
     o.loc=e.loc;
   }
   const termsChanged=['quantity','rate','fee','feeInSettlement'].some(f=>e[f]!==undefined);
   if(termsChanged){
     valid(!o.delivered&&o.paid===0,'برای تغییر مقدار، نرخ یا کارمزد معامله، ابتدا تسویه یا تحویل آن را برگردانید.');
     const nq=e.quantity!==undefined?e.quantity:o.quantity;
     const nr=e.rate!==undefined?e.rate:o.rate;
     const nf=e.fee!==undefined?e.fee:o.fee;
     const nFeeIn=e.feeInSettlement!==undefined?e.feeInSettlement:(o.feeInSettlement!==false);
     valid(natural(nq)&&natural(nr)&&Number.isSafeInteger(nf)&&nf>=0&&typeof nFeeIn==='boolean','مقادیر معامله معتبر نیستند.');
     const cost=mul(nq,nr),ntotal=cost+(nFeeIn?(o.side==='buy'?nf:-nf):0);
     valid(cost>0&&natural(ntotal)&&!(o.side==='sell'&&nf>=cost),'مبلغ معامله یا کارمزد معتبر نیست.');
     if(o.side==='sell')valid(nq<=available(s,o.currency,o.loc)+o.quantity,'موجودی آزاد ارز کافی نیست.');
     o.quantity=nq;o.rate=nr;o.fee=nf;o.feeInSettlement=nFeeIn;o.total=ntotal;
   }
   break;
 }
 case 'settle':case 'deliver':{
   valid(Object.hasOwn(s.orders,e.order),'ابتدا خود معامله را بررسی کنید.');
   const o=s.orders[e.order];
   valid(c===o.currency,'ارز تسویه با معامله متفاوت است.');
   if(k==='settle'){
     valid(e.ref===undefined||typeof e.ref==='string'&&e.ref.length<=64,'شماره پیگیری طولانی است.');
     valid(e.allowOver===undefined||typeof e.allowOver==='boolean');
     valid(e.refundOver===undefined||typeof e.refundOver==='boolean');
     if(e.refundOver===true){
       valid(o.paid>o.total&&m<=o.paid-o.total,'مبلغ بازگشت بیش از اضافه‌پرداخت است.');
       valid(e.paidBefore===o.paid,'ابتدا پرداخت‌های بعدی این معامله را بررسی کنید.');
       o.paid-=m;flow=o.side==='buy'?m:-m;
       s.settlements[o.id]=(s.settlements[o.id]||0)-flow;
     }else{
       valid(m<=o.total-o.paid||e.allowOver===true,'مبلغ از ماندهٔ تسویه بیشتر است.');
       valid(e.paidBefore===o.paid,'ابتدا پرداخت‌های بعدی این معامله را بررسی کنید.');
       o.paid+=m;flow=o.side==='buy'?-m:m;
       s.settlements[o.id]=(s.settlements[o.id]||0)-flow;
     }
   }else{
     valid(!o.delivered&&o.total===m,'تحویل قبلاً انجام شده یا مبلغ معتبر نیست.');
     o.delivered=true;o.doneAt=e.at;
     if(o.feeInSettlement!==false||!o.fee){
       return apply(s,{id:o.id,kind:o.side,loc:o.loc,currency:c,quantity:o.quantity,amount:o.rate,fee:o.fee},true);
     }
     const sign=o.side==='buy'?1:-1,cost=mul(o.quantity,o.rate);
     if(sign===1)s.basis[c]+=cost+o.fee;
     else{
       valid(o.quantity<=available(s,c,o.loc),'موجودی آزاد این ارز کافی نیست.');
       const base=BigInt(s.basis[c]),totalQty=BigInt(s.qty[c]);
       const used=Number((base*BigInt(o.quantity)+totalQty/2n)/totalQty);
       s.basis[c]-=used;gain=(cost-o.fee)-used;s.realized[c]+=gain;
     }
     s.qty[c]+=sign*o.quantity;
     if(o.loc!==undefined)s.stock[o.loc][c]+=sign*o.quantity;
     s.settlements[o.id]=(s.settlements[o.id]||0)-sign*cost;
     if(a&&!e.external){valid(Object.hasOwn(s.accounts,a),'حساب کارمزد موجود نیست.');flow=-o.fee}
     else openingDelta=o.fee;
     valid([s.qty[c],s.basis[c],s.realized[c]].every(Number.isSafeInteger));
   }
   break;
 }
 case 'buy':case 'sell':{
   valid(natural(q),'مقدار ارز را وارد کنید.');const cost=mul(q,m);
   valid(e.party===undefined||typeof e.party==='string'&&e.party.length<=48,'نام طرف معامله طولانی است.');
   valid(e.mkt==null||e.mkt===0||natural(e.mkt),'نرخ بازار معتبر نیست.');
   valid(e.feeInSettlement===undefined||typeof e.feeInSettlement==='boolean');
   valid(cost>0&&Number.isSafeInteger(cost+fee)&&!(k==='sell'&&fee>=cost),'مقدار یا کارمزد نامعتبر است.');
   const sign=k==='buy'?1:-1;
   flow=-sign*cost-fee;
   if(sign===1)s.basis[c]+=cost+fee;
   else {
     valid(q<=available(s,c,e.loc),'موجودی آزاد این ارز کافی نیست.');
     const base=BigInt(s.basis[c]),total=BigInt(s.qty[c]);
     const used=Number((base*BigInt(q)+total/2n)/total);
     s.basis[c]-=used;gain=flow-used;s.realized[c]+=gain;
   }
   s.qty[c]+=sign*q;
   if(e.loc!==undefined)s.stock[e.loc][c]+=sign*q;
   valid([s.qty[c],s.basis[c],s.realized[c]].every(Number.isSafeInteger));break;
 }}
 if(deferred){
   valid(k==='buy'||k==='sell');
   s.settlements[e.id]=(s.settlements[e.id]||0)+flow;flow=0;
 }
 if(e.external!==undefined){
    valid(e.external===true);
    valid(['buy','sell','settle','deliver','rent','deposit','refund','payPartner'].includes(k)&&!deferred&&!a);
    if(k==='settle')openingDelta=cashAdd(totals(s).net,-prev.net);
    flow=0;
 }
 if(flow){s.cash[a]=cashAdd(s.cash[a],flow);valid(k==='bankRecord'||s.cash[a]>=0,'موجودی حساب کافی نیست.');}
 s.expense=cashAdd(s.expense,expense);s.income=cashAdd(s.income,income);
 const next=totals(s);
 return {flow,gain,allocation,rentParts,partner:next.partners-prev.partners,...(next.receivables!==prev.receivables?{receivable:(next.receivables||0)-(prev.receivables||0)}:{}),exposure:next.prepaid-prev.prepaid-next.unpaid+prev.unpaid,principal:next.principal-prev.principal,opening:k==='balanceAdjust'||k==='deliver'||(k==='settle'&&e.external)?openingDelta:k==='propertyMirror'?-m:e.external&&['buy','sell'].includes(k)?next.foreign-prev.foreign-gain:k==='fxStart'?next.foreign-prev.foreign:k==='bankRecord'&&['opening','adjustment'].includes(e.entry)?flow:k==='balanceCheck'?cashAdd(next.net,-prev.net):k==='loan'&&!e.credit?-(e.principal||0):k==='newAccount'?m:k==='newPlace'||k==='placeMeta'?next.property-prev.property:0,net:cashAdd(next.net,-prev.net),debt:next.deposits-prev.deposits,fx:next.foreign-prev.foreign,property:next.property-prev.property,income,expense};
}
const dayMs=86400000;
// The fixed modern offset is safe from 2023. Use the actual local calendar
// for earlier daylight-saving transitions when selecting historical periods.
const gregorian=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',year:'numeric',month:'numeric',day:'numeric'});
function dayNumber(at){
 if(at>=1672531200000)return Math.floor((at+12600000)/dayMs);
 const [m,d,y]=gregorian.format(at).split('/').map(Number);
 return Date.UTC(y,m-1,d)/dayMs;
}
// Only replay already resolved rows. Filtering the raw journal before
// reversals and corrections would bring cancelled transactions back to life.
function closing(rows,blank,end,visit){
 const state=initial(blank);
 for(let i=0;i<rows.length;i++){
  const r=rows[i];
  if(dayNumber(r.at)>end)break;
  apply(state,r);
  if(visit)visit(state,r,rows[i+1]);
 }
 return state;
}
// Correct imported balances only in projections. A definition needed early
// by a lease can carry a later appraisal. Keep its journal entry immutable.
function propertySchedule(rows){
 const homes=new Map(),events=new Map(),opener=new Map();
 const add=(table,d,n)=>table.set(d,cashAdd(table.get(d)||0,n));
 for(const r of rows){
  const d=dayNumber(r.at);
  if(r.kind==='newPlace'){
   const excluded=!!(r.excludeWealth||r.mode==='sold');
   const share=r.owner?.share??100,points=new Map();
   const fullVal=r.owner?.total??r.amount;
   const purchase=r.purchase&&dayNumber(r.purchase.at);
   if(excluded){
    points.set(d,0);
   }else{
    if(purchase!=null)points.set(purchase,Math.round(r.purchase.value*share/100));
    for(const p of r.prices||[]){
     const at=dayNumber(p.at);
     if(purchase==null||at>=purchase)points.set(at,Math.round(p.value*share/100));
    }
    if(!r.prices?.length)points.set(Math.max(d,purchase??d),r.diff.property);
    if(!points.size)points.set(Math.max(d,purchase??d),r.diff.property);
   }
   homes.set(r.id,{name:r.name,points,share,defined:d,acquired:purchase,excluded,fullVal,currentVal:r.diff.property});
   add(opener,d,-r.diff.property);
   add(events,d,-r.diff.property);
  }else if(r.kind==='mark'){
   const home=homes.get(r.property);
   if(!home)continue;
   home.fullVal=r.amount;
   home.currentVal=home.excluded?0:Math.round(r.amount*home.share/100);
   home.points.set(d,home.currentVal);
   add(events,d,-r.diff.property);
  }else if(r.kind==='placeMeta'){
   const home=homes.get(r.property);
   if(!home)continue;
   if(r.owner)home.share=r.owner.share;
   if(r.excludeWealth!==undefined||r.mode!==undefined)home.excluded=!!(r.excludeWealth||r.mode==='sold');
   home.currentVal=cashAdd(home.currentVal,r.diff.property);
   if(r.diff.property!==0){
    home.points.set(d,home.currentVal);
    add(events,d,-r.diff.property);
   }
  }
 }
 for(const h of homes.values()){
  h.list=[...h.points].sort((a,b)=>a[0]-b[0]);
  let last=0;
  for(const [d,v] of h.list){add(events,d,v-last);last=v}
  add(opener,...h.list[0]);
 }
 const offsets=[...events].sort((a,b)=>a[0]-b[0]);
 let total=0;
 for(const pair of offsets){total=cashAdd(total,pair[1]);pair[1]=total}
 function value(h,d,estimate=false){
  const k=h.list.findLastIndex(([date])=>date<=d);
  if(k<0)return {price:0,missing:d>=h.defined&&h.acquired==null};
  const [day,price]=h.list[k],next=h.list[k+1];
  if(estimate&&day<d&&next&&price>0&&next[1]>0)
   return {day,price:Math.round(price*(next[1]/price)**((d-day)/(next[0]-day))),estimated:true};
  return {day,price};
 }
 return {homes,opener,value,offset:d=>offsets.findLast(([at])=>at<=d)?.[1]||0};
}
function reportTotals(rows){
 const out={income:0,expense:0,opening:0,gain:0,net:0,installments:0,proceeds:0};
 for(const r of rows){
   for(const k of ['income','expense','opening','gain','net'])out[k]=cashAdd(out[k],r.diff[k]||0);
   const loanRow=r.kind==='bankRecord'&&r.entry==='loan';
   if(r.kind==='payment'||loanRow&&r.direction==='expense')out.installments=cashAdd(out.installments,r.amount);
   if(r.kind==='loan'&&r.credit||loanRow&&r.direction==='income')out.proceeds=cashAdd(out.proceeds,r.diff.flow);
 }
 return out;
}
// Archive status controls new postings in recording order, not economic date.
// A previously persisted entry may be replayed unchanged, including in an old backup.
function checkArchivedPostings(events,activeRows,prior){
 if(events===prior||!events.some(e=>e.archived===true||e.kind==='mergeAccount'))return;
 const archived=new Set(),merged=new Set();
 const closed=id=>archived.has(id)||merged.has(id);
 for(const [i,e] of events.entries()){
  const row=activeRows.get(e.id);
  if(!row)continue;
  if(e.kind==='accountMeta'){
   if(e.archived===true)archived.add(e.account);
   if(e.archived===false)archived.delete(e.account);
   continue;
  }
  const transfer=e.kind==='transfer'||e.kind==='mergeAccount';
  const posts=row.diff.flow||transfer||['investDelta','investMark','propertyMirror'].includes(e.kind);
  if(posts&&(closed(e.account)||transfer&&closed(e.to))){
   valid(prior[i]===e||JSON.stringify(prior[i])===JSON.stringify(e),
    'ثبت در حساب بایگانی‌شده یا ادغام‌شده ممکن نیست. حساب فعال را انتخاب کنید یا ابتدا حساب را از بایگانی خارج کنید.');
  }
  if(e.kind==='mergeAccount')merged.add(e.account);
 }
}
function read(events,blank=false,history=null,prior=[]){
 const state=initial(blank),rows=[],receipts=new Map(),activeRows=new Map(),byId=new Map(),voided=new Set();
 let latest=-Infinity;
 for(const e of events){
   valid(Number.isSafeInteger(e.at)&&e.at>=latest&&typeof e.id==='string'&&/^[a-zA-Z0-9_-]{1,96}$/.test(e.id)&&!Object.hasOwn(Object.prototype,e.id)&&!byId.has(e.id),'ترتیب یا شناسهٔ ثبت معتبر نیست.');
   latest=e.at;byId.set(e.id,e);
   if(e.kind==='reverse'){
     const original=byId.get(e.target);
     valid(original&&original.kind!=='reverse'&&!voided.has(e.target),'برگشت ثبت ممکن نیست.');voided.add(e.target);
   }
 }
 // Append-only journal, independent economic date. Within a day preserve the recorded sequence.
 const active=events.filter(e=>e.kind!=='reverse'&&!voided.has(e.id));
 // Bring only a non-cash definition forward when a historical receipt depends on it.
 // A credited loan must retain its actual disbursement date.
 const earlier=new Map();
 for(const e of active){
   if(!e.effective||!['payment','rent'].includes(e.kind))continue;
   const def=byId.get(e.kind==='rent'?e.lease:e.loan);
   if(!def||def.credit||!['lease','loan','renewal'].includes(def.kind)||!def.start||
      dayNumber(def.effective??def.at)<=dayNumber(e.effective))continue;
   const day=localDay(e.effective),t=def.start;
   if(monthIndex(day)<monthIndex(t)||monthIndex(day)===monthIndex(t)&&day.d<t.d)continue;
   earlier.set(def.id,Math.min(earlier.get(def.id)??Infinity,e.effective));
 }
 if(earlier.size)for(let i=0;i<active.length;i++){
   const e=active[i];if(earlier.has(e.id))active[i]={...e,effective:earlier.get(e.id)};
 }
 if(active.some(e=>e.effective!=null||e.replaces)){
   const order=new Map(), statementIds=new Map();
   events.forEach((e,i)=>{
    if(e.replaces){
     valid(order.has(e.replaces)&&voided.has(e.replaces)&&(byId.get(e.replaces).kind===e.kind||e.reclassified===true&&
       ['income','expense'].includes(byId.get(e.replaces).kind)&&byId.get(e.replaces).account===e.account&&
       dayNumber(byId.get(e.replaces).effective??byId.get(e.replaces).at)===dayNumber(e.effective??e.at)),'سابقهٔ ویرایش معتبر نیست.');
     const priorId=statementIds.get(e.replaces);
     if(priorId && byId.get(e.replaces).account===e.account){
       valid(!e.statementId || e.statementId===priorId,'شناسهٔ بانکی در ویرایش تغییر کرده است.');
       statementIds.set(e.id,priorId);
     }
     order.set(e.id,order.get(e.replaces));
    }else order.set(e.id,i);
    if(e.statementId)statementIds.set(e.id,e.statementId);
   });
   for(let i=0;i<active.length;i++){
    const row=active[i];
    if(!row.statementId && statementIds.has(row.id))active[i]={...row,statementId:statementIds.get(row.id)};
   }
   for(const e of active)if(e.effective!=null)valid(Number.isSafeInteger(e.effective)&&e.effective>0&&dayNumber(e.effective)<=dayNumber(e.at),'تاریخ عملیات معتبر نیست.');
   active.sort((a,b)=>dayNumber(a.effective??a.at)-dayNumber(b.effective??b.at)||order.get(a.id)-order.get(b.id));
 }
 const bankReferences=new Set();
 for(const source of active){
   if(source.statementId!==undefined){
     const ref=source.statementId;
     valid(typeof source.account==='string' && typeof ref==='string' && ref.trim()===ref &&
       ref.length>0 && ref.length<=128 && !/[\x00-\x1f]/.test(ref),'شناسهٔ بانکی نامعتبر است.');
     const identity=JSON.stringify([source.account,ref]);
     valid(!bankReferences.has(identity),'این شناسهٔ بانکی برای این حساب ثبت شده است.');
     bankReferences.add(identity);
   }
   const e=source.effective==null?source:{...source,recordedAt:source.at,at:source.effective};
   if(e.kind==='chequeLink'){
     const prev=activeRows.get(e.target),ch=state.cheques?.[e.cheque];
     valid(ch&&ch.purpose==='rent'&&['pending','bounced'].includes(ch.status)&&prev?.kind==='rent'&&
       prev.property===ch.property&&e.property===ch.property&&prev.amount===ch.amount&&e.amount===ch.amount&&
       !prev.cheque&&!prev.chequeLink&&state.leases[ch.property]?.periods.some(v=>v.id===ch.lease)&&
       state.leases[ch.property].periods.some(v=>v.id===prev.lease),'چک و دریافت قبلی باید متعلق به همین قرارداد، هم‌مبلغ و بدون اتصال قبلی باشند.');
     ch.status='cleared';ch.payment=prev.id;prev.chequeLink=e.id;prev.linkedCheque=e.cheque;
     continue;
   }
   if(e.kind==='smsLink'){
    const previous=activeRows.get(e.target);
    const incoming=previous?.kind==='transfer'&&previous.to===e.account;
    valid(previous&&e.receipt&&e.flow&&(incoming?!previous.inReceipt&&previous.amount===e.flow:!previous.receipt&&previous.account===e.account&&previous.diff.flow===e.flow),'پیامک باید به یک ثبت معتبر و هم‌مبلغ وصل شود.');
    valid(!receipts.has(e.receipt)&&/^[a-f0-9]{64}$/.test(e.receipt),'این پیامک قبلاً بررسی شده است.');
    if(incoming){previous.inReceipt=e.receipt;previous.inLink=e.id}
    else {previous.receipt=e.receipt;previous.link=e.id}
    receipts.set(e.receipt,e.target);
    continue;
   }
   const diff=history?history(state,e,apply):apply(state,e);
   if(e.kind==='rentTarget'&&activeRows.has(e.targetId)&&diff.rentParts){
     activeRows.get(e.targetId).diff={...activeRows.get(e.targetId).diff,rentParts:diff.rentParts};
   }
   if(e.reclassified){
     const old=byId.get(e.replaces);
     valid(old&&['income','expense'].includes(old.kind)&&diff.flow===(old.kind==='income'?old.amount:-old.amount)&&
       (!old.receipt||old.receipt===e.receipt),'مبلغ و حساب تراکنش قبلی باید حفظ شود.');
   }
   if(e.receipt){
    valid(diff.flow&&/^[a-f0-9]{64}$/.test(e.receipt)&&!receipts.has(e.receipt),'این پیامک قبلاً بررسی شده است.');
    receipts.set(e.receipt,e.id);
   }
   const balance=totals(state);const row={...e,diff,net:balance.net,unknown:balance.unknown};
   rows.push(row);activeRows.set(e.id,row);
 }
 checkArchivedPostings(events,activeRows,prior);
 return {state,rows,summary:totals(state),voided,receipts};
}
// Only actual flows and valuation changes count as changes during a period.
// Opening a pre-existing holding adds to the balance but not to performance.
function performance(rows,now,period){
 const start=dayNumber(now)-period;
 const buckets=Array(period+1).fill(0);
 let income=0,expense=0,openings=0;
 for(const row of rows){
   const i=dayNumber(row.at)-start,d=row.diff;
   if(i<1||i>period)continue;
   buckets[i]=cashAdd(buckets[i],cashAdd(d.net,-d.opening));
   income=cashAdd(income,d.income);expense=cashAdd(expense,d.expense);openings=cashAdd(openings,d.opening);
 }
 const history=propertySchedule(rows);
 let adjustment=history.offset(start);
 for(let i=1;i<buckets.length;i++){
   const o=history.opener.get(start+i)||0;
   openings=cashAdd(openings,o);
   buckets[i]=cashAdd(buckets[i],buckets[i-1]);
   const next=history.offset(start+i);
   buckets[i]=cashAdd(buckets[i],cashAdd(cashAdd(next,-adjustment),-o));
   adjustment=next;
 }
 return {series:buckets,change:buckets.at(-1),income,expense,openings};
}
function demo(now){
 const events=[],day=86400000;
 function at(d,kind,amount,params={}){events.push({at:now-d*day,id:'seed'+events.length,kind,account:'main',amount,...params})}
 for(let d=88;d>=4;d-=3){
   if(d%30===28)at(d,'income',48500000,{note:'حقوق ماهانه'});
   else if(d%30===19)at(d,'rent',15500000,{property:'shop'});
   else if(d%30===13)at(d,'rent',21000000,{property:'flat'});
   else if(d%30===10)at(d,'repair',4100000,{property:'flat'});
   else if(d%30===4)at(d,'rate',d>40?102000:104000,{currency:'USD'});
   else at(d,'expense',(15+(d*37)%80)*100000,{note:['خرید خانه','رفت‌وآمد','خرید روزانه','خدمات'][d%4]});
 }
 at(3,'transfer',5000000,{to:'wallet'});
 at(2,'rent',15500000,{property:'shop'});
 at(1,'buy',104000,{quantity:20000,currency:'USD'});
 at(0,'expense',1250000,{note:'خرید روزانه',account:'wallet'});
 return events;
}
return {propertyUsages,propertyModes,appraisalSources,assetCodes,coinCodes,validHorizons,propertySchedule,closing,fxValue,reportTotals,dayNumber,historyKinds,rialProposal,cashAdd,cashValue,bankAmount,toRials,fromRials,available,repeatedPayment,performance,localDay,days,period,dueAt,propertyTypes,names,rates,accounts,places,types,fx,estate,initial,totals,mul,read,demo}
})();
if(typeof module!=='undefined')module.exports=Book;
