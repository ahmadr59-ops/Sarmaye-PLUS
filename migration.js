'use strict';
// Build a separate journal, retaining source references for every bank entry.
// Replaying it through the ordinary ledger must agree with the source projection.
const Migration=(()=>{
 const B=typeof module==='undefined'?Book:require('./book');
 const T=typeof module==='undefined'?Trial:require('./trial');
 const R=typeof module==='undefined'?Reconcile:require('./reconcile');
 const store=typeof module==='undefined'?journalStore:require('./storage').journalStore;
 const check=(v,m='همهٔ ردیف‌ها به دفتر مقصد نرسیدند.')=>{if(!v)throw Error(m)};
 const sameDay=(a,b)=>a.y===b.y&&a.m===b.m&&a.d===b.d;
 const short=x=>typeof x==='string'?x.trim():'';
 const date=d=>({y:d.y,m:d.m-1,d:d.d});
 const when=t=>T.dateOf({y:t.y,m:t.m,d:t.day});
 function standardize(src,asOf){
  const s=structuredClone(src),openings=new Map(),accounts=new Map(s.accounts.map(x=>[x.id,x]));
  for(const a of s.accounts){
   const bank=short(a.bank),name=short(a.name);
   if(!a.kind)a.kind=/کارگزاری|بورس|سرمایه‌گذاری|سرمایه گذاری|صندوق|ارز|یورو|دلار|طلا|سکه|رمزارز|کریپتو|بیت/.test(bank+' '+name)?'invest':'bank';
   a.name=name||bank;
   if(a.id!==s.fxSnapshot?.account)check(a.name,'نام یکی از حساب‌ها مشخص نیست.');
  }
  const regular=[];
  for(const t of s.tx){
   if(t.nature==='opening'||t.isOpening){
    const a=accounts.get(t.accId);
    check(a&&['bank','invest'].includes(a.kind)&&!openings.has(a.id)&&!a.initBalance&&t.tp==='income'&&(!a.openTxId||a.openTxId===t.id)&&(!t.nature||t.nature==='opening')&&!t.loanId&&!t.home&&!t.isTransfer&&!t.fxRef&&!t.sfSpend&&!t.isAdjust&&!t.fxId,'ماندهٔ افتتاحیه تکراری یا نامشخص است.');
    a.initBalance=t.a;
    openings.set(a.id,{tx:t,at:when(t)});
   }else{
    if(t.nature==='operating'&&!t.loanId)delete t.nature;
    if(t.cat&&['income','expense'].includes(t.tp)){
      const name=s.cats?.[t.tp]?.find(c=>c.id===t.cat)?.n;
      if(typeof name==='string')t.category=name.trim().slice(0,40);
    }
    regular.push(t);
   }
  }
  const end=T.dateOf(asOf);
  for(const a of s.accounts){
   check(!a.openTxId||openings.get(a.id)?.tx.id===a.openTxId,'ردیف افتتاحیهٔ یک حساب پیدا نشد.');
   if(openings.has(a.id))check(openings.get(a.id).at<=end,'افتتاح حساب بعد از تاریخ بررسی است.');
  }
  for(const t of regular)if(openings.has(t.accId)){
   const txAt=when(t),op=openings.get(t.accId);
   if(txAt<op.at)op.at=txAt;
  }
  s.tx=regular;
  return {s,openings};
 }
 function addBudgets(s,asOf,add){
  const plans=s.budgetMonths??{};
  const dict=x=>x&&typeof x==='object'&&!Array.isArray(x);
  check(dict(plans),'جدول بودجه معتبر نیست.');
  const categories=s.cats?.expense||[],names=new Map(),frequency=new Map();
  for(const c of categories){
   const key=String(c.id),name=short(c.n);
   names.set(key,names.has(key)?null:name);
   frequency.set(name,(frequency.get(name)||0)+1);
  }
  let n=0;
  const end=T.dateOf(asOf);
  for(const [period,plan] of Object.entries(plans)){
   check(/^1[34]\d{2}_(?:[0-9]|1[01])$/.test(period)&&dict(plan),'ماه بودجه معتبر نیست.');
   const [y,m]=period.split('_').map(Number),month=y*12+m;
   const at=month>=asOf.y*12+asOf.m?end:T.dateOf({y,m,d:1});
   for(const [key,amount] of Object.entries(plan)){
    if(amount===0)continue;
    const category=names.get(key);
    check(Number.isSafeInteger(amount)&&amount>0&&category&&category.length<=40&&frequency.get(category)===1,'مبلغ یا نام دستهٔ بودجه در سرمایه نامشخص یا تکراری است.');
    add({id:'budget_'+(++n),kind:'budget',at,month,amount,category});
   }
  }
 }
 function addCounts(f,asOf,add){
  const locs=new Map(f.settings.locs.map(x=>[x.id,short(x.name)])),end=T.dateOf(asOf);
  // Preserve the source comparison as a snapshot. It never changes live stock.
  const units=n=>{
   const u=Math.round(n*100);
   check(Number.isFinite(n)&&n>=0&&Number.isSafeInteger(u)&&Math.abs(n-u/100)<1e-8,'مقدار شمارش ارز یا دقت آن معتبر نیست.');
   return u;
  };
  for(const c of f.counts){
   const at=T.dateOf(c.date),location=locs.get(c.loc);
   check(typeof c.id==='string'&&/^[\w-]{1,64}$/.test(c.id)&&at<=end&&location&&Object.hasOwn(B.names,c.cur),'شناسه، ارز، محل یا تاریخ شمارش قبلی معتبر نیست.');
   add({id:'count_'+c.id,kind:'fxCount',at,amount:units(c.amt),expected:units(c.expected),location,currency:c.cur});
  }
 }
 function convert(input,source,openings){
  const {s,fx:{state:f}}=input,legacy=T.replay(source.events);
  const events=[],seen=new Set(),origins=new Map();
  const groups=new Map(),home=new Map(),loans=new Map(),leases=new Map(),closed=new Map(),dues=new Map(),trades=new Map(),payments=new Map();
  const line=(key,t)=>{if(!groups.has(key))groups.set(key,[]);groups.get(key).push(t)};
  const add=(e,rows=[])=>{
   for(const t of rows){check(t&&!seen.has(t.id),'یک ثبت بانکی بیش از یک بار استفاده شده است.');seen.add(t.id)}
   if(rows.length){
    origins.set(e.id,rows.map(x=>x.id));
    if(rows.length===1&&short(rows[0].dsc))e.note=short(rows[0].dsc).slice(0,72);
   }
   events.push(e);
  };
  const tx=new Map(s.tx.map(t=>[t.id,t]));
  for(const t of s.tx){
   if(t.isTransfer)line('t_'+t.transferId,t);
   if(t.installmentId)line('lp_'+t.installmentId,t);
   if(t.nature==='loanDisbursement')line('l_'+t.loanId,t);
   if(t.home?.id)home.set('h_'+t.home.id,t);
  }
  for(const pair of groups.values()){
   const leg=pair.find(t=>t.isTransfer&&t.fxRef);
   if(!leg)continue;
   check(pair.filter(t=>t.fxRef).length===1,'رسید ارزی روی هر دو طرف انتقال ثبت شده است.');
   const x=f.fxLinks[leg.fxRef];
   payments.set('fp_'+leg.fxRef,pair);payments.set('f_'+x.deal,pair);
  }
  for(const e of source.events)if(e.deferred){
   const d=f.deals.find(x=>'f_'+x.id===e.id);
   const order={id:'order_'+d.id,at:T.dateOf(d.date),kind:'order',...(e.loc?{loc:e.loc}:{}),currency:e.currency,side:e.kind,quantity:e.quantity,amount:e.amount,fee:e.fee};
   trades.set(e.id,{order,paid:0});add(order);
  }
  for(const e of source.events){
   const {id,kind,amount,at,account}=e,base={id,at,amount};
   if(kind==='newAccount'){
    const opening=openings.get(id.slice(2));
    add({...e,at:opening?.at??at},opening?[opening.tx]:[]);
   }else if(kind==='loanHistory'){
    const first=e.dues[0],start=B.localDay(first.at),term=e.dues.length;
    const variable=e.dues.some((d,i)=>d.amount!==first.amount||!sameDay(B.dueAt({start},i),B.localDay(d.at)));
    const installments=e.dues.map(d=>({date:B.localDay(d.at),amount:d.amount}));
    loans.set(id,{list:e.dues,paid:0});
    add({id,at,kind:'loan',name:e.name,amount:first.amount,principal:e.principal,start,term,...(variable?{installments}:{}),...(account?{credit:true,account}:{})},groups.get(id));
   }else if(kind==='loanPaid'){
    const l=loans.get(e.loan),dueIndex=l.list.findIndex(x=>x.id===e.allocations[0].id);
    check(dueIndex>=0);
    add({...base,kind:'payment',account,loan:e.loan,part:e.part,dueIndex,paidBefore:l.paid,coverNext:true},groups.get(id));
    l.paid+=amount;
   }else if(kind==='loanCheck'){
    if(amount)add({...base,kind:'balanceCheck',loan:e.loan,paidAtCheck:loans.get(e.loan).paid});
   }else if(kind==='lease'||kind==='renew'){
    const tenant=e.tenant||leases.get(e.property)?.tenant;
    const start=B.localDay(at);
    if(kind==='lease')dues.set(e.id,e.periods.flatMap(v=>v.dues.map(d=>d.idx)));
    const entry={...base,kind:kind==='lease'?'lease':'renewal',property:e.property,tenant,term:e.term,deposit:e.deposit,start,inArrears:true};
    if(kind==='renew')entry.lease=leases.get(e.property).id;
    leases.set(e.property,entry);add(entry);
   }else if(kind==='closeLease'){
    const lease=leases.get(e.property);
    check(lease,'دورهٔ قرارداد پایان‌یافته یافت نشد.');
    add({...e,lease:lease.id});
    closed.set(e.lease,lease.id);leases.delete(e.property);
   }else if(kind==='rent'){
    const dueIndex=dues.get(e.lease).indexOf(e.allocations[0].idx);
    check(dueIndex>=0);
    add({...base,kind,...(account?{account}:{}),property:e.property,lease:leases.get(e.property).id,dueIndex,...(e.cheque?{cheque:e.cheque}:{}),...(e.external?{external:true}:{})},e.external?[]:[home.get(id)]);
   }else if(kind==='deposit'||kind==='refund')add({...e},e.external?[]:[home.get(id)]);
   else if(kind==='fxSettlement'){
    const o=trades.get(e.deal);
    add({...base,kind:'settle',currency:o.order.currency,order:o.order.id,account,paidBefore:o.paid},payments.get(id));
    o.paid+=amount;
   }else if(e.deferred){
    const {order}=trades.get(id);
    const total=B.mul(e.quantity,e.amount)+(kind==='buy'?e.fee:-e.fee);
    add({id,kind:'deliver',at,order:order.id,currency:e.currency,amount:total});
   }else if(kind==='buy'||kind==='sell'){
    const {deferred,...entry}=e;add(entry,payments.get(id));
   }else if(kind==='investDelta')add({...e},[tx.get(id.slice(2))]);
   else if(kind==='fxMark')add({...e},[tx.get(id.slice(3))]);
   else if(kind==='transfer')add({...e},groups.get(id));
   else if(kind==='repair'||kind==='income'||kind==='expense')add({...e},[tx.get(id.slice(2))]);
   else if(kind==='payPartner')add({...e},e.external?[]:[tx.get(source.paidByBank.get(id))]);
   else{check(['propertyMirror','cheque','newPlace','rate','custody','relocate','fxSpend','fxStart','fxSwap','order','settle','deliver'].includes(kind));add({...e})}
  }
  check(seen.size===s.tx.length+openings.size);
  addBudgets(s,input.asOf,add);
  // Migrate default budgets (month: 0) when present and unambiguous
  if(s.budgets&&typeof s.budgets==='object'&&!Array.isArray(s.budgets)){
    const categories=s.cats?.expense||[],names=new Map(),freq=new Map();
    for(const c of categories){const key=String(c.id),name=short(c.n);names.set(key,names.has(key)?null:name);freq.set(name,(freq.get(name)||0)+1)}
    let bn=0;const end=T.dateOf(input.asOf);
    for(const [key,amount] of Object.entries(s.budgets)){
      const category=names.get(key);
      if(Number.isSafeInteger(amount)&&amount>0&&category&&category.length<=40&&freq.get(category)===1){
        add({id:'dbudget_'+(++bn),kind:'budget',at:end,month:0,amount,category});
      }
    }
  }
  // Preserve tenant phone/note directory metadata when provided
  for(const t of input.property?.state?.tenants||[]){
    if(t&&typeof t.id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(t.id)&&short(t.name)&&(short(t.phone)||short(t.note))){
      add({id:'ten_'+t.id,kind:'tenantRecord',at:T.dateOf(input.asOf),amount:0,tenantId:t.id,name:short(t.name).slice(0,48),phone:short(t.phone).slice(0,24),note:short(t.note).slice(0,200)});
    }
  }
  addCounts(f,input.asOf,add);
  const rank=e=>e.kind==='custody'?-1:['newAccount','newPlace'].includes(e.kind)?0:e.kind==='order'?1:2;
  events.sort((a,b)=>a.at-b.at||rank(a)-rank(b));
  const result=store({},null,B).validate(events,true),st=result.state,old=legacy.state;
  const rows=new Map(result.rows.map(r=>[r.id,r]));
  for(const e of legacy.rows){
   const target=rows.get(e.id);
   if(!target&&e.kind==='loanCheck'&&!e.amount)continue;
   check(target&&target.at===(e.kind==='newAccount'?openings.get(e.id.slice(2))?.at??e.at:e.at)&&target.diff.flow===e.diff.flow,'اثر بانکی یا تاریخ یک ثبت در مقصد متفاوت است.');
   if(e.kind==='loanPaid'||e.kind==='rent'){
    const rent=e.kind==='rent',parts=rent?target.diff.rentParts:target.diff.allocation.parts;
    check(parts.length===e.allocations.length&&parts.every((x,i)=>{
     const a=e.allocations[i];
     return x.amount===a.amount&&(rent?dues.get(e.lease)[x.index]===a.idx:loans.get(e.loan).list[x.index].id===a.id);
    }),'تخصیص سررسید در مقصد با سابقهٔ پرداخت برابر نیست.');
   }
  }
  for(const k of ['cash','qty','basis','realized','rates','held','value','rent','repairs','partnerDue','locations']){
   check(Object.keys(st[k]).length===Object.keys(old[k]).length&&Object.entries(old[k]).every(([id,n])=>st[k][id]===n),'ماندهٔ حساب، ارز یا ملک پس از انتقال برابر نیست.');
  }
  for(const [id,stock] of Object.entries(old.stock))check(Object.entries(stock).every(([c,n])=>st.stock[id][c]===n),'موجودی محل نگهداری در مقصد تغییر کرده است.');
  const checkSchedule=(list,dues)=>check(list.length===dues.length&&dues.every((d,i)=>sameDay(list[i].date,B.localDay(d.at))&&list[i].amount===d.amount&&list[i].amount-list[i].paid===d.left),'مانده یا تاریخ یک سررسید در مقصد تغییر کرده است.');
  for(const [id,l] of Object.entries(old.loans)){
   check(st.loans[id].principal===l.principal);checkSchedule(st.loans[id].schedule,l.dues);
  }
  for(const [id,l] of Object.entries(old.leases)){
   const lease=st.leases[id];
   check(lease?.deposit===l.deposit);checkSchedule(lease.schedule,l.dues);
  }
  for(const [id,l] of Object.entries(old.closed||{})){
   const lease=st.closed?.[closed.get(id)];
   check(lease?.property===l.property&&lease.tenant===l.tenant&&lease.deposit===l.deposit&&lease.paid===l.paid);
   checkSchedule(lease.schedule,l.dues);
  }
  check(st.income===old.income&&st.expense===old.expense&&result.summary.net===source.net&&
    (input.external||result.summary.unpaid===0&&result.summary.prepaid===0),'جمع درآمد، هزینه یا خالص دارایی پس از انتقال یکسان نیست.');
  return {events,origins,covered:seen.size,net:result.summary.net,checks:source.checks};
 }
 function inspect(files,now=Date.now(),choices=new Map(),rounded=new Set()){
  const report=R.run(files),find=k=>files.find(x=>x.kind===k)?.state;
  const src=find('s'),f=find('f'),p=find('p');
  const issues=[],omitted=[],counts={tx:src?.tx.length||0,accounts:src?.accounts.length||0,loans:src?.loans?.length||0,deals:f?.deals.length||0,properties:p?.properties.length||0,contracts:p?.contracts.length||0};
  const output={report,issues,counts,omitted};
  if(!src&&!f&&!p)issues.push('فایل دفتر را انتخاب کنید.');
  if(!src)omitted.push('بانک وارد نشده است. رسیدهای بدون پیوند، ماندهٔ حساب بانکی نمی‌سازند.');

  if(report.comparison&&!report.comparison.match)issues.push('دو فایل سرمایه متفاوت‌اند. هیچ‌کدام انتخاب نشد.');
  if(report.finance.some(x=>!x.covered))issues.push('گردش همهٔ حساب‌ها تأیید نشد.');
  if(report.finance.some(x=>x.issues.length)||report.links.issues.length)issues.push('ابتدا موارد گزارش‌شده را در برنامهٔ مبدأ بررسی کنید.');
  if(src&&!f&&(src.fxSnapshot||src.fxAccountId||src.tx.some(x=>x.fxRef||x.sarafiSent)))issues.push('برای ثبت‌های ارزی، فایل صرافی هم لازم است.');
  if(src&&!p&&(src.amlakDep?.portfolio||src.tx.some(x=>x.home||x.amlakSent)))issues.push('برای رسیدهای ملکی، فایل املاک هم لازم است.');
  if(src&&(src.properties?.length||src.rentalContracts?.length||src.rentPayments?.length||src.depositOpenings?.length))issues.push('سوابق قدیمی املاک در سرمایه باید با پرونده‌های املاک تطبیق داده شوند.');
  if(src?.fx?.length||src?.amlakOutbox?.length||src?.sarafiOutbox?.length)issues.push('ارزهای قدیمی یا درخواست‌های ارسال‌نشده در سرمایه وجود دارد.');
  if(f)for(const [k,label] of Object.entries({bridge:'رسید معلق ارز'}))if(f[k]?.length)issues.push(label+' · '+f[k].length+' مورد');
  if(p)for(const [k,label] of Object.entries({bridge:'رسید معلق املاک'}))if(p[k]?.length)issues.push(label+' · '+p[k].length+' مورد');
  if(!counts.accounts&&!counts.properties&&!counts.deals&&!f?.openings?.length&&!f?.rates?.length)issues.push('دفتر مبدأ خالی است.');
  if(issues.length)return output;
  try{
   const asOf=date(B.localDay(now));
   const {s,openings}=standardize(src||{accounts:[],tx:[]},asOf);
   const input={s,copy:s,asOf,external:!src,choices,rounded,fx:{type:'sarafi-backup',version:4,state:f||{deals:[],rates:[],settings:{locs:[{id:'me'}]},openings:[],moves:[],spends:[],swaps:[],counts:[],bridge:[]}},
    property:{type:'amlak-backup',version:1,state:p||{properties:[],tenants:[],contracts:[],payments:[]}}};
   const source=T.run(input);
   if(source.pending)output.pending=source.pending;
   if(source.issues.length){issues.push(...source.issues);return output}
   const plan=convert(input,source,openings);
   const mirror=plan.events.find(e=>e.kind==='propertyMirror');
   if(mirror){
     const i=src.accounts.findIndex(a=>'a_'+a.id===mirror.account);
     check(i>=0&&report.finance[0].balances[i]?.before===mirror.amount,'ماندهٔ حساب نماینده با گردش سرمایه نمی‌خواند.');
     omitted.push('ماندهٔ حساب نمایندهٔ املاک ('+mirror.amount.toLocaleString('fa-IR')+' تومان) از جمع حساب‌ها خارج شد. ارزش سهم ملک یک بار در املاک لحاظ می‌شود.');
   }
   if(s.fxSnapshot){
    const mirror=s.accounts.find(x=>x.id===s.fxSnapshot.account);
    check(!mirror.initBalance,'حساب واسط ارز ماندهٔ اولیه دارد.');
    const balance=report.finance[0].balances[s.accounts.indexOf(mirror)];
    check(balance && balance.before===s.fxSnapshot.target,'ماندهٔ حساب واسط ارز با گزارش صرافی برابر نیست.');
    omitted.push('حساب واسط ارز در موجودی صرافی لحاظ شد و دوباره به وجه نقد اضافه نشد.');
   }
   if(p)omitted.push('ارزش، سهم، سوابق قیمت و مبلغ خرید ثبت‌شده منتقل می‌شوند. نشانی، مساحت و نرخ‌های جانبی در فایل اصلی می‌مانند.');
   if(src?.budgets&&Object.keys(src.budgets).length)omitted.push('بودجهٔ پیش‌فرض بدون ماه مشخص منتقل نمی‌شود.');
   if(!f)omitted.push('فایل صرافی انتخاب نشده است.');
   if(!p)omitted.push('فایل املاک انتخاب نشده است.');
   omitted.push('تنظیمات، قفل، فهرست دسته‌های استفاده‌نشده، پیامک، مشخصات بانکی و اطلاعات تماس منتقل نمی‌شوند. یادداشت‌ها حداکثر ۷۲ نویسه‌اند.');
   output.plan=plan;
  }catch(e){issues.push(e.name==='Error'?e.message:'ساختار یکی از سوابق پشتیبانی نمی‌شود.')}
  return output;
 }
 // Only project a single snapshot. Never conceal differences between two
 // backups, change their objects, or remove a transaction to obtain a match.
 function review(files,now=Date.now(),choices=new Map()){
  const sources=files.filter(x=>x.kind==='s');
  if(sources.length!==1)return inspect(files,now,choices);
  const source=sources[0],adjustments=[];
  const tx=source.state.tx.map((t,i)=>{
   const after=B.rialProposal(t.a);
   if(after===null||!['income','expense'].includes(t.tp))return t;
   adjustments.push({row:i+1,id:t.id,before:t.a,after});
   return {...t,a:after};
  });
  if(!adjustments.length)return inspect(files,now,choices);
  const working=files.map(x=>x===source?{...x,state:{...x.state,tx}}:x);
  const data=inspect(working,now,choices,new Set(adjustments.map(x=>x.id)));
  data.adjustments=adjustments;
  data.reviewLabels=adjustments.map(({row})=>{
    const t=source.state.tx[row-1];
    const date=[t.y,t.m,t.day].every(Number.isInteger)?[t.y,t.m+1,t.day].join('/'):'';
    return [t.tp==='income'?'واریز':'برداشت',date].filter(Boolean).join(' · ');
  });
  return data;
 }
 return {inspect,review};
})();
if(typeof module!=='undefined')module.exports=Migration;
