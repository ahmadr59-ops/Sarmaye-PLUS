'use strict';
// Produce a temporary cash projection, with one operation per transfer pair.
// Other modules supply matching evidence, never additional bank entries.
const Reconcile=(()=>{
 const B=typeof module==='undefined'?Book:require('./book');
 const {need,dict}=typeof module==='undefined'?Intake:require('./intake');
 const id=x=>typeof x==='string'&&x.trim()&&x.length<=250&&!/[\x00-\x1f]/.test(x);
 const whole=Number.isSafeInteger;
 const positive=x=>whole(x)&&x>0;
 const index=(rows,label)=>{
  need(Array.isArray(rows),'فهرست '+label+' کامل نیست.');
  const result=new Map();
  for(const item of rows){
   need(dict(item)&&id(item.id)&&!result.has(item.id),'شناسهٔ تکراری یا ناقص در '+label+' پیدا شد. بررسی متوقف شد.');
   result.set(item.id,item);
  }
  return result;
 };
 const date=(x,day=x?.d)=>x&&whole(x.y)&&x.y>=1300&&x.y<1500&&whole(x.m)&&x.m>=0&&x.m<12&&positive(day)&&day<=B.days(x.y,x.m+1)?[x.y,x.m+1,day].join('/'):'';
 const when=t=>date(t,t.day);
 const clean=x=>typeof x==='string'?x.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,100):'';
 function same(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
 }
 const different=(a,b)=>Array.from(new Set([...Object.keys(a),...Object.keys(b)])).filter(key=>!same(a[key],b[key]));
 const groups={accounts:'حساب‌ها',loans:'وام‌ها',security:'قفل',cats:'دسته‌بندی‌ها',properties:'املاک',budgets:'بودجه',budgetMonths:'بودجه',fx:'ارز',fxSnapshot:'گزارش ارز',amlakDep:'گزارش املاک',smsQueue:'صف پیامک',sarafiOutbox:'صف صرافی',amlakOutbox:'صف املاک'};
 const fields={a:'مبلغ',tp:'جهت',day:'تاریخ',y:'تاریخ',m:'تاریخ',dsc:'توضیح',cat:'دسته',accId:'حساب',home:'ملک',loanId:'وام',transferId:'انتقال',fxRef:'صرافی'};
 const categories=(keys,labels)=>Array.from(new Set(keys.map(k=>Object.hasOwn(labels,k)?labels[k]:'سایر اطلاعات')));
 function diff(A,B){
  const rows=[],a=A.tx,b=B.tx;
  for(const [key,t] of a){
   const u=b.get(key);
   if(!u)rows.push({side:1,a:A.describe(t)});
   else if(!same(t,u))rows.push({side:0,a:A.describe(t),b:B.describe(u),fields:categories(different(t,u),fields)});
  }
  for(const [key,u] of b)if(!a.has(key))rows.push({side:2,b:B.describe(u)});
  const rest=s=>{const {tx,_savedAt,_storageRev,...content}=s;return content};
  const other=categories(different(rest(A.s),rest(B.s)),groups);
  const reordered=!rows.length&&A.s.tx.some((t,i)=>t.id!==B.s.tx[i].id);
  return {rows,other,reordered,match:!rows.length&&!other.length&&!reordered};
 }
 const faNumber=n=>n.toLocaleString('fa-IR',{useGrouping:false});
 function finance(s,fileIndex){
  const sourceLabel='پشتیبان سرمایه'+(fileIndex?' دوم':'');
  function amountError(x){
   if(typeof x!=='number'||!Number.isFinite(x))return 'مبلغ عددی نیست';
   if(x<0)return 'مبلغ منفی است';
   if(x>0&&x<0.05)return 'مبلغ کمتر از نیم ریال است و با گرد کردن صفر می‌شود';
   if(!B.cashValue(x))return x>=2**49?'مبلغ از محدودهٔ دقیق خارج است':'مبلغ با دقت یک ریال قابل ثبت نیست';
   return '';
  }
  const tx=index(s.tx,'تراکنش‌ها'),accounts=index(s.accounts,'حساب‌ها'),pairs=new Map(),source=new Map(),cash=new Map(),seen=new Map(),issues=[],operations=[];
  const describe=t=>({date:when(t),amount:t.a,kind:t.tp==='income'?'واریز':'برداشت',account:clean(accounts.get(t.accId)?.name)||clean(accounts.get(t.accId)?.bank)||'بدون حساب',note:clean(t.dsc),id:t.id});
  for(const [k,v] of accounts){
   const n=v.initBalance??0;need(B.cashValue(n),sourceLabel+' · ماندهٔ اولیهٔ حساب '+faNumber(cash.size+1)+' با دقت یک ریال قابل ثبت نیست.');
   cash.set(k,n);source.set(k,B.toRials(n));
  }
  const loans=index(s.loans??[],'وام‌ها');
  const issue=(msg,t)=>issues.push({msg,t:t&&describe(t)});
  // Never report a partial balance or guess direction for an unreadable row.
  const invalid=[];
  let row=0,rialCount=0;
  for(const t of tx.values()){
   row++;
   const why=[!['income','expense'].includes(t.tp)&&'نوع واریز یا برداشت مشخص نیست',amountError(t.a)].filter(Boolean);
   if(why.length)invalid.push('ردیف '+faNumber(row)+' · '+why.join(' و '));
   else if(!whole(t.a))rialCount++;
  }
  need(!invalid.length,sourceLabel+' · '+faNumber(invalid.length)+' تراکنش نیاز به بررسی دارد. '+invalid.slice(0,3).join('، ')+(invalid.length>3?' و موارد دیگر':'')+'. فایل اصلی را تغییر ندهید.');
  for(const t of tx.values()){
   if(!when(t))issue('تاریخ تراکنش ناقص یا نامعتبر است.',t);
   if(!accounts.has(t.accId))issue('حساب تراکنش پیدا نشد.',t);
   else source.set(t.accId,source.get(t.accId)+B.toRials(t.tp==='income'?t.a:-t.a));
   if(t.isTransfer){
    if(!id(t.transferId)){issue('انتقال بدون شناسه است.',t);continue}
    if(!pairs.has(t.transferId))pairs.set(t.transferId,[]);
    pairs.get(t.transferId).push(t);
   }else{
    operations.push({from:t.tp==='expense'?t.accId:null,to:t.tp==='income'?t.accId:null,amount:t.a,ids:[t.id]});
    const sig=JSON.stringify([t.accId,when(t),t.tp,t.a,clean(t.dsc).trim(),t.cat]);
    if(seen.has(sig))issues.push({msg:'دو ثبت مشابه با شناسه‌های مختلف. هر دو حفظ شده‌اند.',t:describe(t),other:describe(seen.get(sig))});
    else seen.set(sig,t);
   }
   if(t.loanId&&!(loans.has(t.loanId)))issue('وام این تراکنش پیدا نشد.',t);
   if(t.nature==='pendingReceipt'||t.fxReview)issue('این تراکنش هنوز تعیین تکلیف نشده است.',t);
  }
  let transfers=0;
  for(const pair of pairs.values()){
   const out=pair.find(x=>x.tp==='expense'),into=pair.find(x=>x.tp==='income');
   if(pair.length!==2||!out||!into||out.a!==into.a||into.accId===out.accId||!when(out)||when(out)!==when(into)){
    issue('مبلغ، تاریخ، حساب یا طرف دوم انتقال را بررسی کنید.',pair[0]);continue;
   }
   operations.push({from:out.accId,to:into.accId,amount:out.a,ids:[out.id,into.id]});transfers++;
  }
  const touched=new Set();
  for(const op of operations){
   for(const [k,v] of [[op.from,-op.amount],[op.to,op.amount]])if(cash.has(k)){
    cash.set(k,B.cashAdd(cash.get(k),v));
   }
   for(const key of op.ids){need(!touched.has(key));touched.add(key)}
  }
  const balances=[];
  for(const [k,n] of source){
   const before=B.fromRials(n);
   const account=accounts.get(k);
   balances.push({name:clean(account.name)||clean(account.bank)||clean(k),before,after:cash.get(k)});
  }
  const covered=touched.size===tx.size&&[...tx.values()].every(t=>accounts.has(t.accId)&&when(t))&&balances.every(b=>b.before===b.after);
  return {s,tx,describe,summary:{issues,transfers,balances,rialCount,covered,count:tx.size,operations:operations.length,unpaired:tx.size-touched.size}};
 }
 function checkLinks(s,f,p){
  const issues=[],fx=new Map(),homes=new Map(),seen=new Set(),matched={fx:0,property:0};
  const flag=(msg,t)=>issues.push({msg,t:t&&s?.describe(t)});
  const add=(map,key,t)=>{
   if(!id(key)||map.has(key)){flag('شناسهٔ رسید بانکی تکراری یا ناقص است.',t);return}
   map.set(key,t);
  };
  if(s)for(const t of s.tx.values()){
   if(t.fxRef)add(fx,t.fxRef,t);
   if(t.sarafiSent&&!t.fxRef&&!t.isTransfer)flag('پیوند تراکنش ارسالی به صرافی ناقص است.',t);
   if(t.home?.id||t.amlakSent)add(homes,t.home?.id,t);
   if(t.home?.id&&t.fxRef)flag('یک تراکنش هم‌زمان به ارز و ملک متصل شده است.',t);
  }
  if(f){
   const deals=index(f.deals,'معامله‌های صرافی'),payments=new Map();
   need(dict(f.fxLinks??{}));
   for(const d of deals.values()){
    const pays=index(d.pays,'پرداخت‌های معامله');
    payments.set(d.id,pays);
    need(['buy','sell'].includes(d.kind)&&Number.isFinite(d.amt)&&d.amt>0&&Number.isFinite(d.rate)&&d.rate>0&&whole(d.fee??0)&&(d.fee??0)>=0&&date(d.date),'مشخصات معاملهٔ ارز معتبر نیست.');
    let paid=0;
    for(const v of pays.values()){need(positive(v.amount)&&date(v.date),'مبلغ یا تاریخ پرداخت ارز معتبر نیست.');paid+=v.amount}
    const total=Math.round(d.amt*d.rate)+(d.feeInSettlement===true?(d.kind==='buy'?1:-1)*(d.fee||0):0);
    need(whole(paid)&&positive(total),'مبلغ نهایی معاملهٔ ارز معتبر نیست.');
    if(s&&(d.done!==true||paid!==total))flag('معاملهٔ باز یا تسویهٔ ناقص در صرافی · '+clean(d.cur)+' · '+date(d.date));
   }
   for(const [key,x] of Object.entries(f.fxLinks||{})){
    const d=deals.get(x?.deal),pay=payments.get(x?.deal)?.get(x?.payment),t=fx.get(key),src=x?.source;
    const unique=JSON.stringify([x?.deal,x?.payment]);
    if(!pay||seen.has(unique)||f.bridgeDone?.[key]!==1||src?.id!==key||pay.amount!==x.amount||src.a!==pay.amount||src.kind!==(d.kind==='buy'?'pay':'recv')||date(pay.date)!==date(x.date)||date(pay.date)!==date(src.date))flag('رسید معاملهٔ ارز تکراری، ناقص یا ناسازگار است.',t);
    else if(s){
     if(!t||t.a!==pay.amount||when(t)!==date(pay.date)||t.tp!==(d.kind==='buy'?'expense':'income')||(src.rev||0)!==(t.fxRev||0)||t.fxVerified!==true||t.fxResult!=='settled'||t.fxReview)flag('پرداخت ارز با ثبت بانک تطبیق ندارد.',t);
     else matched.fx++;
    }
    seen.add(unique);fx.delete(key);
   }
   for(const t of fx.values())flag('رسید صرافی برای این تراکنش پیدا نشد.',t);
  }
  if(p){
   const props=index(p.properties,'املاک'),leases=index(p.contracts,'قراردادها'),tenants=index(p.tenants,'مستأجران'),used=new Set();
   function receipt(c,r,kind){
    need(positive(r.amount)&&date(r.date),'تاریخ یا مبلغ اجاره یا ودیعه معتبر نیست.');
    if(!r.bankId)return;
    const t=homes.get(r.bankId);
    if(!id(r.bankId)||used.has(r.bankId))flag('رسید بانکی ملک تکراری یا نامعتبر است.',t);
    else if(s){
     if(!t||t.home?.pid!==c?.propertyId||t.home?.kind!==kind||t.a!==r.amount||when(t)!==date(r.date)||t.tp!==(kind==='deposit'&&r.dir==='out'?'expense':'income'))flag('رسید اجاره یا ودیعه با ثبت بانک تطبیق ندارد.',t);
     else matched.property++;
    }
    used.add(r.bankId);homes.delete(r.bankId);
   }
   for(const c of leases.values()){
    if(!props.has(c.propertyId)||!tenants.has(c.tenantId))flag('ملک یا مستأجر قرارداد پیدا نشد.');
    for(const m of index(c.moves??[],'گردش ودیعه').values()){
     if(!['in','out'].includes(m.dir)||(m.holder!=='me'&&!(m.holder==='partner'&&!m.bankId)))flag('جهت یا محل نگهداری ودیعه نیاز به بررسی دارد.');
     receipt(c,m,'deposit');
    }
   }
   for(const r of index(p.payments,'دریافت‌های اجاره').values()){
    const c=leases.get(r.contractId);
    if(!c){flag('قرارداد یک دریافت اجاره پیدا نشد.');continue}
    receipt(c,r,'rent');
   }
   for(const t of homes.values())flag('رسید املاک برای این تراکنش پیدا نشد.',t);
  }
  return {issues,matched};
 }
 function run(files){
  need(files.length>0&&files.length<=4,'یک تا چهار فایل انتخاب کنید.');
  const states=k=>files.filter(o=>o.kind===k).map(o=>o.state);
  const ss=states('s'),ff=states('f'),pp=states('p');
  need(ss.length<=2&&ff.length<=1&&pp.length<=1,'حداکثر دو نسخهٔ سرمایه، یک صرافی و یک املاک انتخاب کنید.');
  const books=ss.map(finance),comparison=books.length===2?diff(...books):null;
  // Conflicting bank snapshots are never picked by order, timestamp or size.
  const source=(comparison&&!comparison.match)||books.some(b=>!b.summary.covered)?null:books[0],f=ff[0],p=pp[0];
  const links=checkLinks(source,f,p);
  return {finance:books.map(b=>b.summary),comparison,links,joined:!!source,fx:f?.deals.length,properties:p?.properties.length,rents:p?.payments.length};
 }
 return {run};
})();
if(typeof module!=='undefined')module.exports=Reconcile;
