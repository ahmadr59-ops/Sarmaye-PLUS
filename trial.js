'use strict';
// Read-only rehearsal on decoded fixture data. Never open a file, contact a service,
// read device storage or apply a result to a journal.
const Trial=(()=>{
 const B=typeof module==='undefined'?Book:require('./book.js');
 const H=typeof module==='undefined'?HistoryTrial:require('./history.js');
 const compare=typeof module==='undefined'?compareEvents:require('./storage.js').compareEvents;
 const day=86400000;
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const positive=n=>Number.isSafeInteger(n)&&n>0;
 const ident=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(x)&&!Object.hasOwn(Object.prototype,x);
 function index(rows,label){
   const map=new Map();
   check(Array.isArray(rows),'فهرست '+label+' ناقص است.');
   for(const x of rows){
     check(ident(x?.id)&&!map.has(x.id),'شناسهٔ تکراری یا نامعتبر در '+label);
     map.set(x.id,x);
   }
   return map;
 }
 // All three source journals store zero-based months. The unified journal uses one-based months.
 function dateOf(x){
   const {y,m,d}=x||{};
   check([y,m,d].every(Number.isInteger)&&y>=1301&&y<1500&&m>=0&&m<12&&d>0&&d<=B.days(y,m+1),'تاریخ شمسی نامعتبر است.');
   const ord=p=>p.y*400+p.m*32+p.d;
   const target=ord({y,m:m+1,d});
   let lo=Date.UTC(y+621,2,17,9),hi=lo+375*day;
   while(lo<hi){
     const at=lo+Math.floor((hi-lo)/(2*day))*day;
     if(ord(B.localDay(at))<target)lo=at+day;else hi=at;
   }
   check(ord(B.localDay(lo))===target,'تاریخ نیاز به بررسی دارد.');
   return lo;
 }
 function files(scenario='clean'){
   const dt=(d,m=8)=>({y:1405,m,d});
   const tx=(id,day,tp,a,extra={})=>({id,y:1405,m:8,day,tp,a,accId:'bank',...extra});
   const s={accounts:[{id:'bank',kind:'bank',name:'روزمره',initBalance:30000000},
    {id:'save',kind:'bank',name:'پس‌انداز',initBalance:0},{id:'fx',name:'ارز',kind:'invest',initBalance:0}],
    fxSnapshot:{account:'fx',target:1400000},amlakDep:{portfolio:{value:2500000000,count:1,covered:1,stale:0}},
    tx:[tx('in',1,'income',10000000),tx('out',2,'expense',500000),
        tx('from',3,'expense',4000000,{isTransfer:true,transferId:'one'}),
        tx('to',3,'income',4000000,{isTransfer:true,transferId:'one',accId:'save'}),
        tx('purchase',4,'expense',1400000,{isTransfer:true,transferId:'two',fxRef:'fx1',fxVerified:true,fxResult:'settled',sarafiSent:1}),
        tx('mirror',4,'income',1400000,{isTransfer:true,transferId:'two',accId:'fx',sarafiSent:1}),
        tx('dep',5,'income',150000000,{amlakSent:1,nature:'deposit',home:{id:'h1',pid:'apt',kind:'deposit'}}),
        tx('rent',6,'income',8000000,{amlakSent:1,home:{id:'h2',pid:'apt',kind:'rent'}})]};
   const f={v:4,settings:{locs:[{id:'me',name:'کیف پول'}]},openings:[],counts:[],moves:[],spends:[],swaps:[],bridge:[],
    rates:[{id:'r',cur:'CNY',rate:14000,date:dt(4)}],
    deals:[{id:'d1',cur:'CNY',loc:'me',kind:'buy',amt:100,rate:14000,fee:0,done:true,doneDate:dt(4),date:dt(4),pays:[{id:'p1',date:dt(4),amount:1400000}]}],
    bridgeDone:{fx1:1},fxLinks:{fx1:{source:{id:'fx1',kind:'pay',a:1400000,date:dt(4),rev:0},deal:'d1',payment:'p1',amount:1400000,date:dt(4)}}};
   const p={properties:[{id:'apt',name:'آپارتمان نمونه',myShare:100,type:'res',value:2500000000,valueDate:dt(1),collector:'me'}],
     tenants:[{id:'person',name:'مستأجر نمونه'}],
     contracts:[{id:'c1',propertyId:'apt',tenantId:'person',periods:[{sy:1405,sm:7,sd:6,dur:12,rent:8000000}],deposit:150000000,status:'active',
       moves:[{id:'move',bankId:'h1',date:dt(5),dir:'in',holder:'me',amount:150000000}]}],
     payments:[{id:'payment',bankId:'h2',contractId:'c1',date:dt(6),amount:8000000,ownership:{myShare:100,collector:'me'}}]};
   H.build(s,f,p,scenario==='advanced'?'complex':scenario,tx,dt);
   if(scenario==='advanced'){
     const owner={myShare:60,partner:'شریک نمونه',collector:'me'};
     Object.assign(p.properties[0],owner);
     for(const r of p.payments)r.ownership={...owner};
     s.amlakDep.portfolio.value=1500000000;
     f.settings.locs.push({id:'safe',name:'صندوق'});
     f.moves.push({id:'move1',date:dt(5),cur:'CNY',amt:35.5,from:'me',to:'safe'});
     Object.assign(s.loans[0].schedule[1],{a:1800000,day:9});
     Object.assign(s.loans[0].schedule[2],{a:2400000,day:15});
   }
   const copy=structuredClone(s);
   if(scenario==='extra')copy.tx.push(tx('extra',7,'expense',250000));
   if(scenario==='changed')copy.tx[1].a+=100000;
   if(scenario==='duplicate')p.payments.push({...p.payments[0],id:'payment2'});
   if(scenario==='pending')f.deals[0].done=false;
   if(scenario==='value')s.fxSnapshot.target=1500000;
   if(scenario==='partner')p.contracts[0].moves[0].holder='partner';
   return {s,copy,fx:{type:'sarafi-backup',version:4,state:f},property:{type:'amlak-backup',version:1,state:p},asOf:dt(7)};
 }
 function replay(events){
   function post(s,e,normal){
     const {kind,amount,account}=e;
     const before=B.totals(s);
     let flow=0,income=0,expense=0;
     if(kind==='loanHistory'){
       s.loans[e.id]={id:e.id,name:e.name,principal:e.principal,paid:0,interest:0,dues:e.dues.map(d=>({...d,left:d.amount}))};
       if(account)flow=amount;
     }else if(kind==='loanPaid'){
       const l=s.loans[e.loan];
       check(l&&((e.part===null)===(l.principal===null)),'اصل پرداختی تأیید نشد.');
       for(const a of e.allocations){
         const due=l.dues.find(d=>d.id===a.id);
         check(due&&due.left>=a.amount,'پرداخت قسط بیش از مانده است.');due.left-=a.amount;
       }
       if(e.part!==null){
         l.principal-=e.part;expense=amount-e.part;l.interest+=expense;
         check(l.principal>=0&&expense>=0,'تفکیک اصل و سود معتبر نیست.');
       }
       l.paid+=amount;flow=-amount;
     }else if(kind==='loanCheck'){
       s.loans[e.loan].principal=amount;
     }else if(kind==='fxSettlement'){
       flow=e.direction==='pay'?-amount:amount;
       s.settlements??={};
       s.settlements[e.deal]=(s.settlements[e.deal]||0)-flow;
     }else if(e.deferred){
       s.settlements??={};
       return normal(s,e,true);
     }else if(kind==='lease'&&e.periods){
       const diff=normal(s,e);
       const l=s.leases[e.property];
       l.dues=e.periods.flatMap(p=>p.dues.map(d=>({...d,left:d.amount})));
       l.periods=e.periods;
       return diff;
     }else if(kind==='renew'){
       const l=s.leases[e.property];
       check(l?.id===e.lease,'قرارداد اولیه برای تمدید پیدا نشد.');
       l.deposit=e.deposit;l.monthly=amount;l.term=e.term;l.start=e.start;
     }else if(kind==='closeLease'){
       const l=s.leases[e.property];
       check(l?.id===e.lease&&!l.dues.some(d=>d.left)&&s.held[e.property]===0,'قرارداد پایان‌یافته اجاره یا ودیعهٔ تسویه‌نشده دارد.');
       s.closed??={};s.closed[l.id]={...l,property:e.property};
       delete s.leases[e.property];
     }else if(kind==='rent'&&e.allocations){
       const l=s.leases[e.property];
       check(l?.id===e.lease&&e.allocations.reduce((n,x)=>n+x.amount,0)===amount,'تخصیص اجاره معتبر نیست.');
       for(const a of e.allocations){
         const d=l.dues.find(x=>x.idx===a.idx);
         check(d&&d.left>=a.amount,'پرداخت اجاره بیش از مبلغ ماه است.');d.left-=a.amount;
       }
       l.paid+=amount;s.rent[e.property]+=amount;flow=e.external?0:amount;
       if(e.cheque){
        const ch=s.cheques?.[e.cheque];
        check(ch&&ch.amount===amount&&ch.status==='pending','چک پرداخت‌شده منطبق نیست.');
        ch.status='cleared';ch.payment=e.id;
       }
       const owner=s.owners[e.property];
       income=owner?Math.round(amount*owner.share/100):amount;
       if(owner)s.partnerDue[e.property]=B.cashAdd(s.partnerDue[e.property],owner.collector==='partner'?-income:amount-income);
     }else return normal(s,e);
     if(flow){
       check(Object.hasOwn(s.accounts,account)&&B.cashAdd(s.cash[account],flow)>=0,'ماندهٔ حساب برای پرداخت کافی نیست.');
       s.cash[account]=B.cashAdd(s.cash[account],flow);
     }
     s.income=B.cashAdd(s.income,income);s.expense=B.cashAdd(s.expense,expense);
     const after=B.totals(s);
     return {flow,income,expense,net:B.cashAdd(after.net,-before.net),principal:after.principal-before.principal,opening:0,gain:0,property:0,fx:0,debt:after.debt-before.debt};
   }
   return B.read(events,true,post);
 }
 function prepare({s,copy,fx,property,asOf,external=false,choices=new Map(),rounded=new Set()}){
   const end=dateOf(asOf);
   const tx=index(s.tx,'تراکنش‌ها'),accounts=index(s.accounts,'حساب‌ها');
   index(copy.tx,'پشتیبان مالی');
   const diff=compare(s.tx,copy.tx);
   if(!diff.identical)return {issues:['نسخهٔ دستگاه و پشتیبان مالی متفاوت‌اند. ابتدا ثبت‌های متفاوت را بررسی کنید. هیچ نسخه‌ای خودکار انتخاب نشد.'],diff};
   for(const field of ['accounts','loans']){
     const left=s[field]||[],right=copy[field]||[];
     index(right,field==='loans'?'وام‌های پشتیبان':'حساب‌های پشتیبان');
     check(compare(left,right).identical,field==='loans'?'برنامه یا ماندهٔ وام در دو نسخه متفاوت است.':'حساب‌های دو نسخه یکسان نیستند.');
   }
   check(fx.type==='sarafi-backup'&&fx.version===4&&property.type==='amlak-backup'&&property.version===1,'نوع یا نسخهٔ فایل شناخته نشد.');
   const f=fx.state,p=property.state;
   const deals=index(f.deals,'معامله‌ها'),rates=index(f.rates,'نرخ‌ها'),props=index(p.properties,'املاک'),tenants=index(p.tenants,'مستأجران'),contracts=index(p.contracts,'قراردادها'),payments=index(p.payments,'اجاره‌ها');
   check(!['bridge'].some(k=>!Array.isArray(f[k])||f[k].length),'ماندهٔ اول دوره یا گردش ویژهٔ ارز نیاز به بررسی جداگانه دارد.');
   const locs=index(f.settings.locs,'محل‌های نگهداری ارز'),multi=locs.size>1;
   check(locs.size&&(!multi||[...locs.values()].every(o=>typeof o.name==='string'&&o.name.trim())),'نام محل نگهداری ارز مشخص نیست.');
   const stock=new Map([...locs.keys()].map(id=>[id,new Map()]));
   function adjust(loc,c,n){
     const map=stock.get(loc);
     map.set(c,(map.get(c)||0)+n);
   }
   check(!s.fx?.length&&!s.amlakOutbox?.length&&!s.sarafiOutbox?.length,'حواله یا درخواست در انتظار نیاز به بررسی جداگانه دارد.');
   const bank=new Map(),links=new Map(),pairs=new Map(),refs=new Map(),expected=new Map(),events=[],matched=[];
   const candidates=new Map(),usedBank=new Set(),paidByBank=new Map();
   const mirror=s.fxSnapshot?.account;
   const mapped=(s.wealth?.positions??[]).filter(x=>x?.code==='PROPERTY');
   const propertyAccount=mapped[0]?.id;
   if(mapped.length)check(mapped.length===1&&accounts.get(propertyAccount)?.kind==='invest'&&propertyAccount!==mirror&&
     props.size>0&&s.amlakDep?.portfolio,'حساب نمایندهٔ املاک یکتا نیست یا گزارش متناظر ندارد. پشتیبان سرمایه و املاک را با هم بررسی کنید.');
   const costs=[],costClaims=new Map();
   if(s.fxAccountId)check(s.fxAccountId===mirror,'گزارش متناظر حساب واسط ارز موجود نیست. گزارش صرافی را با سرمایه تطبیق دهید.');
   if(mirror)check(accounts.get(mirror)?.kind==='invest','حساب واسط ارز تأیید نشد.');
   const insert=(id,at,kind,amount,props={})=>{
     check(at<=end&&positive(at),'ثبت خارج از بازهٔ مقایسه است.');
     events.push({id,at,kind,amount,...props});
   };
   const when=t=>dateOf({y:t.y,m:t.m,d:t.day});
   const first=Math.min(end,...s.tx.map(when));
   for(const [id,a] of accounts){
     if(id===mirror)continue;
     check(['bank','invest'].includes(a.kind)&&B.cashValue(a.initBalance??0)&&(a.initBalance??0)>=0,'نوع یا ماندهٔ اولیهٔ حساب نیاز به بررسی دارد.');
     const aMeta={};
     if(typeof a.bank==='string'&&a.bank.trim())aMeta.bank=a.bank.trim().slice(0,48);
     if(typeof a.card==='string'&&/^\d{16}$/.test(a.card.replace(/[\s-]/g,'')))aMeta.card=a.card.replace(/[\s-]/g,'');
     if(typeof a.expiry==='string'&&/^\d{2}\/(?:0[1-9]|1[0-2])$/.test(a.expiry.trim()))aMeta.expiry=a.expiry.trim();
     if(typeof a.iban==='string'&&/^IR\d{24}$/.test(a.iban.replace(/[\s-]/g,'').toUpperCase()))aMeta.iban=a.iban.replace(/[\s-]/g,'').toUpperCase();
     if(typeof a.accountNo==='string'&&a.accountNo.trim())aMeta.accountNo=a.accountNo.trim().slice(0,36);
     if(typeof a.color==='string'&&/^#[0-9a-fA-F]{6}$/.test(a.color))aMeta.color=a.color;
     bank.set(id,a.initBalance??0);insert('a_'+id,first,'newAccount',bank.get(id),{name:a.name,...aMeta,...(a.kind==='invest'?{role:'investment'}:{})});
   }
   const ctx={check,index,ident,positive,insert,when,end,matched,dateOf};
   const loanReports=H.loans(ctx,s,bank,first),stages=[],plans=new Map();
   for(const t of tx.values()){
     check(accounts.has(t.accId)&&B.cashValue(t.a)&&t.a>0&&['income','expense'].includes(t.tp)&&when(t)<=end,'تراکنش بانکی نامعتبر یا خارج از بازه است.');
     if(!Number.isSafeInteger(t.a))check(!t.loanId&&!t.home&&!t.amlakSent&&!t.fxRef&&!t.sarafiSent,'مبلغ ریالی مرتبط با وام، املاک یا معاملهٔ ارز نیاز به بررسی دارد.');
     check(!t.sfSpend&&!t.isOpening&&!t.fxId&&!t.isAdjust,'تراکنش ویژهٔ مالی نیاز به بررسی جداگانه دارد.');
     if(bank.has(t.accId))bank.set(t.accId,B.cashAdd(bank.get(t.accId),t.tp==='income'?t.a:-t.a));
     if(mirror&&t.accId===mirror&&t.nature==='revaluation'){
       check(t.sarafi===1&&t.cat==='revaluation'&&!t.isTransfer&&!t.transferId&&!t.loanId&&!t.home&&!t.amlakSent&&!t.fxRef&&!t.sarafiSent&&!t.installmentId&&!t.balanceCorrection,'ثبت ارزش‌گذاری حساب واسط قابل تأیید نیست.');
       insert('fm_'+t.id,when(t),'fxMark',t.a,{direction:t.tp});
       continue;
     }
     if(t.transferFeeFor){
       check(!t.loanId&&!t.isTransfer&&!t.nature&&t.tp==='expense'&&s.tx.some(x=>x.isTransfer&&x.transferId===t.transferFeeFor&&x.tp==='expense'&&x.accId===t.accId&&when(x)===when(t)),'کارمزد انتقال بدون برداشت متناظر است.');
     }
     if(t.nature==='revaluation'&&accounts.get(t.accId).kind==='invest'&&!t.isTransfer&&!t.loanId&&!t.home&&!t.fxRef){
       insert('b_'+t.id,when(t),'investDelta',t.a,{account:'a_'+t.accId,direction:t.tp});continue;
     }
     if(t.loanId)continue;
     if(t.isTransfer){
       check(ident(t.transferId)&&!t.home,'شناسهٔ انتقال داخلی نامعتبر است.');
       if(!pairs.has(t.transferId))pairs.set(t.transferId,[]);
       pairs.get(t.transferId).push(t);continue;
     }
     check(t.accId!==mirror&&!t.fxRef&&!t.sarafiSent,'طرف بانکی معاملهٔ ارز مشخص نیست.');
     if(['op','cap'].includes(t.home?.kind)){
       const h=t.home,x=props.get(h.pid);
       check(x&&t.tp==='expense'&&!t.nature&&!t.amlakSent&&!h.id&&!t.transferFeeFor&&
         ['mine','ratio','custom'].includes(h.mode),'هزینهٔ ملک یا روش تقسیم قابل تطبیق نیست.');
       const mine=h.mode==='mine'?t.a:h.mode==='ratio'?Math.round(t.a*x.myShare/100):h.mine;
       check(Number.isSafeInteger(mine)&&mine>=0&&mine<=t.a&&(mine===t.a||x.myShare<100),'سهم هزینه با مالکیت ملک سازگار نیست.');
       costClaims.set(h.pid,B.cashAdd(costClaims.get(h.pid)||0,t.a-mine));
       costs.push(t);continue;
     }
     if(t.home||t.amlakSent){
       check(ident(t.home?.id)&&!links.has(t.home.id),'شناسهٔ اتصال ملک تکراری یا ناقص است.');
       links.set(t.home.id,t);continue;
     }
     check(!t.nature&&!t.depositPid&&!t.isRent,'ارتباط تراکنش با ملک روشن نیست.');
     // Only ordinary bank entries qualify. Never match an amount changed by a rounding proposal.
     if(p.settlements?.length&&positive(t.a)&&accounts.get(t.accId).kind==='bank'&&
        !rounded.has(t.id)&&!t.transferId&&!t.transferFeeFor&&!t.balanceCorrection&&!t.sarafi&&!t.fxReview&&!t.installmentId){
       const key=when(t)+'/'+t.tp;
       if(!candidates.has(key))candidates.set(key,[]);
       candidates.get(key).push({id:t.id,amount:t.a,account:accounts.get(t.accId).name,note:String(t.dsc||'').slice(0,72),category:t.category});
     }
     insert('b_'+t.id,when(t),t.tp,t.a,{account:'a_'+t.accId,...(t.category?{category:t.category}:{})});
   }
   for(const [id,group] of pairs){
     const src=group.find(x=>x.tp==='expense'),dest=group.find(x=>x.tp==='income');
     check(group.length===2&&src&&dest&&src.accId!==dest.accId&&src.a===dest.a&&when(src)===when(dest),'دو طرف انتقال داخلی با هم نمی‌خوانند.');
     if(group.some(t=>t.accId===mirror)){
       const leg=src.accId===mirror?dest:src;
       check(ident(leg.fxRef)&&!refs.has(leg.fxRef)&&leg.fxVerified===true&&leg.fxResult==='settled'&&!leg.fxReview,'رسید نهایی صرافی با تراکنش بانک تطبیق ندارد.');
       refs.set(leg.fxRef,leg);
     }else{
       check(!group.some(t=>t.fxRef||t.sarafiSent),'حساب واسط صرافی نامعلوم است.');
       insert('t_'+id,when(src),'transfer',src.a,{account:'a_'+src.accId,to:'a_'+dest.accId});matched.push('انتقال داخلی');
     }
   }
   const used=new Set(),prices=new Map();
   // The source picks the first row when both day and timestamp tie.
   const orderedRates=[...rates.values()].reverse();
   for(const r of orderedRates)check(Number.isSafeInteger(r.at??0)&&(r.at??0)>=0,'زمان ثبت نرخ نامعتبر است.');
   for(const r of orderedRates.sort((a,b)=>dateOf(a.date)-dateOf(b.date)||(a.at??0)-(b.at??0))){
     check(Object.hasOwn(B.names,r.cur)&&positive(r.rate),'نرخ ارز نامعتبر است.');
     prices.set(r.cur,r.rate);insert('r_'+r.id,dateOf(r.date),'rate',r.rate,{currency:r.cur});
   }
   // Reconstruct source quantities and cost independently of the destination journal.
   const sourceFx=[],quantity=n=>{
     const q=Math.round(n*100);check(positive(q)&&q/100===n,'دقت مقدار ارز بیشتر از دو رقم است.');return q;
   };
   const leg=(c,loc,q)=>{
     check(Object.hasOwn(B.names,c)&&locs.has(loc),'ارز یا محل نگهداری نامعتبر است.');
     adjust(loc,c,q);expected.set(c,(expected.get(c)||0)+q);
   };
   if(multi){
     const locations=[...locs.values()].map(({id,name})=>({id,name:name.trim()}));
     insert('locations',Math.min(first,...f.deals.map(d=>dateOf(d.date)),...f.openings.map(o=>dateOf(o.date))),'custody',locations.length,{locations});
   }
   f.openings.forEach((o,i)=>{
     const at=dateOf(o.date),parts=Object.entries(o.bals||{me:o.me||0,sahar:o.sahar||0}).filter(([,n])=>n!==0);
     check(parts.length&&positive(o.cost),'بهای افتتاحیهٔ ارز مشخص نیست.');
     let left=parts.reduce((n,[,v])=>n+quantity(v),0),cost=o.cost;
     for(const [j,[loc,v]] of parts.entries()){
       const q=quantity(v),m=q===left?cost:Math.round(cost*q/left),id='op_'+i+'_'+j;
       check(positive(m),'بهای افتتاحیه در هر محل را بررسی کنید.');
       leg(o.cur,loc,q);insert(id,at,'fxStart',m,{currency:o.cur,quantity:q,...(multi?{loc}:{})});
       sourceFx.push({id,at,time:-1,c:o.cur,q,v:m});left-=q;cost-=m;
     }
   });
   const openOrders=[];
   for(const [id,d] of deals){
     check(external||d.done===true,'تحویل ارز هنوز تأیید نشده است. تا روشن شدن وضعیت، این معامله وارد موجودی نمی‌شود.');
     check(Object.hasOwn(B.names,d.cur)&&locs.has(d.loc)&&['buy','sell'].includes(d.kind)&&(external||d.pays.length>0),'تسویه یا محل نگهداری ارز نیاز به بررسی دارد.');
     const q=Math.round(d.amt*100),buy=d.kind==='buy',fee=d.fee??0;
     const feeIn=d.feeInSettlement===true||!fee;
     check(positive(q)&&q/100===d.amt&&positive(d.rate)&&Number.isSafeInteger(fee)&&fee>=0&&(external||feeIn),'دقت مقدار یا کارمزد ارز نیاز به بررسی دارد.');
     const face=Math.round(d.amt*d.rate);
     const settleAmt=face+(feeIn?(buy?fee:-fee):0);
     check(face===B.mul(q,d.rate),'گرد کردن مبلغ ارز با دفتر مبدأ اختلاف دارد.');
     const dealMeta={...(typeof d.party==='string'&&d.party.trim()?{party:d.party.trim().slice(0,48)}:{}),...(positive(d.mkt)?{mkt:d.mkt}:{}),...(typeof d.note==='string'&&d.note.trim()?{note:d.note.trim().slice(0,72)}:{}),feeInSettlement:feeIn};
     if(external&&(d.done!==true||!feeIn||d.pays.reduce((n,p)=>n+p.amount,0)!==settleAmt)){
       check(!Object.keys(f.fxLinks||{}).length&&d.pays.every(p=>dateOf(p.date)<=end),'رسید ارزی نیازمند تطبیق بانکی است.');
       const dAt=dateOf(d.date);
       openOrders.push({id,d,dAt,q,buy,fee,feeIn,settleAmt,dealMeta});
       insert('order_'+id,dAt,'order',d.rate,{currency:d.cur,side:d.kind,quantity:q,...(multi?{loc:d.loc}:{}),fee,...dealMeta});
       let paidSoFar=0;
       for(const pay of d.pays){
         const pAt=dateOf(pay.date);
         insert('os_'+id+'_'+pay.id,pAt,'settle',pay.amount,{order:'order_'+id,currency:d.cur,paidBefore:paidSoFar,external:true,...(typeof pay.ref==='string'&&pay.ref.trim()?{ref:pay.ref.trim().slice(0,64)}:{})});
         paidSoFar+=pay.amount;
       }
       if(d.done===true){
         const doneAt=dateOf(d.doneDate||d.date);
         adjust(d.loc,d.cur,buy?q:-q);
         expected.set(d.cur,(expected.get(d.cur)||0)+(buy?q:-q));
         sourceFx.push({id:'od_'+id,at:doneAt,time:d.at??0,c:d.cur,q:buy?q:-q,v:face+(buy?fee:-fee)});
         insert('od_'+id,doneAt,'deliver',settleAmt,{order:'order_'+id,currency:d.cur,external:true});
       }
       continue;
     }
     const amount=settleAmt,at=dateOf(d.doneDate||d.date);
     sourceFx.push({id:'f_'+id,at,time:d.at??0,c:d.cur,q:buy?q:-q,v:amount});
     if(external){
       check(!Object.keys(f.fxLinks||{}).length&&d.pays.every(p=>dateOf(p.date)<=end)&&d.pays.reduce((n,p)=>n+p.amount,0)===amount,'رسید ارزی نیازمند تطبیق بانکی است.');
       leg(d.cur,d.loc,buy?q:-q);
       insert('f_'+id,at,d.kind,d.rate,{quantity:q,currency:d.cur,...(multi?{loc:d.loc}:{}),fee,external:true,...dealMeta});continue;
     }
     const parts=[...index(d.pays,'پرداخت ارز').values()].map(pay=>{
       const found=Object.entries(f.fxLinks||{}).filter(([,x])=>x.deal===id&&x.payment===pay.id);
       check(found.length===1,'شناسهٔ پرداخت صرافی قابل تطبیق نیست.');
       const [ref,x]=found[0],t=refs.get(ref),paidAt=dateOf(pay.date);
       check(t&&!used.has(ref)&&f.bridgeDone[ref]===1&&x.source.id===ref&&x.source.kind===(buy?'pay':'recv')&&t.tp===(buy?'expense':'income')&&(x.source.rev||0)===(t.fxRev||0)&&[x.amount,x.source.a,t.a].every(n=>n===pay.amount)&&[when(t),dateOf(x.date),dateOf(x.source.date)].every(n=>n===paidAt),'مبلغ، تاریخ یا جهت پرداخت صرافی با بانک مغایرت دارد.');
       used.add(ref);
       return {ref,at:paidAt,amount:pay.amount,account:'a_'+t.accId};
     }).sort((a,b)=>a.at-b.at);
     check(parts.reduce((n,x)=>n+x.amount,0)===amount,'جمع پرداخت‌های بانکی با مبلغ تسویهٔ معامله برابر نیست. معامله را بررسی کنید.');
     check(dateOf(d.date)<=at&&parts.every(x=>x.at>=dateOf(d.date)),'تاریخ تحویل یا پرداخت قبل از معامله است.');
     const deferred=parts.length>1||parts[0].at!==at;
     adjust(d.loc,d.cur,buy?q:-q);
     expected.set(d.cur,(expected.get(d.cur)||0)+(buy?q:-q));
     if(deferred){
       for(const v of parts)insert('fp_'+v.ref,v.at,'fxSettlement',v.amount,{account:v.account,deal:'f_'+id,direction:buy?'pay':'recv'});
       stages.push({deal:'f_'+id,at,parts,amount,currency:d.cur,buy,qty:d.amt});
     }
     insert('f_'+id,at,d.kind,d.rate,{quantity:q,currency:d.cur,...(multi?{loc:d.loc}:{}),account:parts[0].account,fee,deferred});
     matched.push((buy?'خرید ':'فروش ')+B.names[d.cur]);
   }
   for(const [id,m] of index(f.moves,'جابه‌جایی ارز')){
     const q=Math.round(m.amt*100);
     check(multi&&positive(q)&&q/100===m.amt&&Object.hasOwn(B.names,m.cur)&&locs.has(m.from)&&locs.has(m.to)&&m.from!==m.to,'مقدار یا مسیر جابه‌جایی ارز معتبر نیست.');
     adjust(m.from,m.cur,-q);adjust(m.to,m.cur,q);
     insert('move_'+id,dateOf(m.date),'relocate',q,{currency:m.cur,from:m.from,to:m.to,...(typeof m.note==='string'&&m.note.trim()?{note:m.note.trim().slice(0,72)}:{})});
   }
   for(const [id,x] of index(f.spends,'خرج ارز')){
     const q=quantity(x.amt),at=dateOf(x.date);
     leg(x.cur,x.loc,-q);
     insert('sp_'+id,at,'fxSpend',q,{quantity:q,currency:x.cur,...(multi?{loc:x.loc}:{}),category:String(x.cat||'سایر').slice(0,40),...(typeof x.note==='string'&&x.note.trim()?{note:x.note.trim().slice(0,72)}:{})});
     sourceFx.push({id:'sp_'+id,at,time:x.at??0,c:x.cur,q:-q});
   }
   for(const [id,x] of index(f.swaps,'تبدیل ارز')){
     const q=quantity(x.fromAmt),received=quantity(x.toAmt),at=dateOf(x.date);
     leg(x.fromCur,x.fromLoc,-q);leg(x.toCur,x.toLoc,received);
     insert('sw_'+id,at,'fxSwap',q,{quantity:q,currency:x.fromCur,received,dest:x.toCur,...(multi?{loc:x.fromLoc,destLoc:x.toLoc}:{}),...(typeof x.note==='string'&&x.note.trim()?{note:x.note.trim().slice(0,72)}:{})});
     sourceFx.push({id:'sw_'+id,at,time:x.at??0,c:x.fromCur,q:-q,dest:x.toCur,received});
   }
   check(used.size===refs.size&&used.size===Object.keys(f.fxLinks||{}).length,'رسید ارز بدون معامله باقی مانده است.');
   const propertyMap={res:'res',com:'com',office:'office',villa:'villa',store:'store',factory:'factory',garden:'garden',plot:'orchard',land:'parcel',farm:'farm',other:'other'};
   const partners=new Map(),held=new Map(),partnerHeldMap=new Map(),rent=new Map(),seen=new Set(),leaseByPlace=new Map(),shares=new Map();
   const standaloneProp=!s.amlakDep?.portfolio;
   for(const [id,x] of props){
     const same=o=>o?.myShare===x.myShare&&o.collector===x.collector&&(x.myShare===100||o.partner?.trim()===x.partner?.trim());
     check((x.history==null||Array.isArray(x.history)&&x.history.every(h=>same(h.owner))),'تغییر سهم شریک به بررسی جداگانه نیاز دارد.');
     const excluded=!!(x.excludeWealth||x.mode==='sold');
     check(Number.isFinite(x.myShare)&&x.myShare>0&&x.myShare<=100&&(x.collector==='me'||x.collector==='partner'&&x.myShare<100)&&(standaloneProp||!excluded)&&Object.hasOwn(propertyMap,x.type)&&positive(x.value)&&dateOf(x.valueDate)<=end&&(standaloneProp||end-dateOf(x.valueDate)<=90*day),'سهم، نوع یا تاریخ ارزیابی ملک نیاز به بررسی دارد.');
     const share=x.myShare,partial=share<100;
     if(x.purchase)check(positive(x.purchase.value)&&Number.isSafeInteger(x.purchase.fees??0)&&(x.purchase.fees??0)>=0&&dateOf(x.purchase.date)<=end,'مبلغ یا تاریخ خرید ملک معتبر نیست.');
     if(x.prices!=null){
       check(Array.isArray(x.prices),'فهرست قیمت ملک معتبر نیست.');
       const dates=new Set(),latest=dateOf(x.valueDate);
       for(const row of x.prices){
         const at=dateOf(row.date);
         check(positive(row.value)&&!dates.has(at)&&at<=latest&&(at!==latest||row.value===x.value),'سوابق ارزیابی با ارزش روز ملک همخوان نیست.');
         dates.add(at);
       }
     }
     const prices=(x.prices||[]).map(r=>({at:dateOf(r.date),value:r.value})).sort((a,b)=>a.at-b.at);
     if(!prices.length||prices.at(-1).at<dateOf(x.valueDate))prices.push({at:dateOf(x.valueDate),value:x.value});
     if(partial)partners.set(id,0);
     const pMeta={};
     if(typeof x.usage==='string'&&B.propertyUsages.includes(x.usage))pMeta.usage=x.usage;
     if(typeof x.mode==='string'&&B.propertyModes.includes(x.mode))pMeta.mode=x.mode;
     if(typeof x.address==='string'&&x.address.trim())pMeta.address=x.address.trim().slice(0,160);
     if(typeof x.alias==='string'&&x.alias.trim())pMeta.alias=x.alias.trim().slice(0,36);
     if(typeof x.note==='string'&&x.note.trim())pMeta.note=x.note.trim().slice(0,200);
     if(typeof x.area==='number'&&Number.isFinite(x.area)&&x.area>0&&x.area<=1e8)pMeta.area=x.area;
     if(typeof x.builtArea==='number'&&Number.isFinite(x.builtArea)&&x.builtArea>0&&x.builtArea<=1e8)pMeta.builtArea=x.builtArea;
     if(Number.isInteger(x.yearBuilt)&&x.yearBuilt>=1200&&x.yearBuilt<=1500)pMeta.yearBuilt=x.yearBuilt;
     if(excluded)pMeta.excludeWealth=true;
     insert('p_'+id,Math.min(first,dateOf(x.valueDate)),'newPlace',partial?Math.round(x.value*share/100):x.value,
      {name:x.name,type:propertyMap[x.type],...pMeta,...(prices.length?{prices}:{}),...(x.purchase?{purchase:{at:dateOf(x.purchase.date),value:x.purchase.value,fees:x.purchase.fees??0}}:{}),...(partial?{owner:{share,partner:x.partner?.trim(),total:x.value,...(x.collector==='partner'?{collector:'partner'}:{})}}:{})});
     held.set(id,0);partnerHeldMap.set(id,0);rent.set(id,0);
   }
   for(const t of costs){
     const h=t.home;
     insert('b_'+t.id,when(t),'repair',t.a,{account:'a_'+t.accId,property:'p_'+h.pid,shareMode:h.mode,costType:h.kind,...(h.mode==='custom'?{mine:h.mine}:{})});
   }
   const cheques=index(p.cheques||[],'چک‌ها');
   function linked(c,x,kind){
     if(kind==='rent'&&x.ownership.collector==='partner')check(!x.bankId,'اجارهٔ نزد شریک نباید به بانک من متصل باشد.');
     if(external||kind==='rent'&&x.ownership.collector==='partner'){
      check(!x.bankId,'رسید دارای پیوند بانکی به فایل سرمایه نیاز دارد.');
      insert('h_'+kind+'_'+x.id,dateOf(x.date),kind,x.amount,{external:true,property:'p_'+c.propertyId,...(kind==='rent'?{lease:'c_'+c.id,allocations:plans.get(c.id).splits.get(x.id),...(x.chequeId?{cheque:'ch_'+x.chequeId}:{})}:{})});
      return;
     }
     check(ident(x.bankId)&&!seen.has(x.bankId),'یک رسید بانکی املاک ناقص یا تکراری است. اجاره یا ودیعه دوباره ثبت نشد.');
     const b=links.get(x.bankId),pid=c.propertyId;
     check(b&&b.home.pid===pid&&b.home.kind===(kind==='rent'?'rent':'deposit')&&b.a===x.amount&&b.tp===(kind==='refund'?'expense':'income')&&when(b)===dateOf(x.date),'رسید ملک با تاریخ، مبلغ یا حساب تراکنش مربوط همخوان نیست.');
     seen.add(x.bankId);
     insert('h_'+x.bankId,when(b),kind,b.a,{account:'a_'+b.accId,property:'p_'+pid,...(kind==='rent'?{lease:'c_'+c.id,allocations:plans.get(c.id).splits.get(x.id),...(x.chequeId?{cheque:'ch_'+x.chequeId}:{})}:{})});
     matched.push(B.types[kind]);
   }
   const startOf=c=>{
     const x=c.periods[0];
     return dateOf({y:x.sy,m:x.sm,d:x.sd});
   };
   const byContract=new Map();
   for(const x of payments.values()){
     check(contracts.has(x.contractId),'قرارداد دریافت اجاره پیدا نشد.');
     if(!byContract.has(x.contractId))byContract.set(x.contractId,[]);
     byContract.get(x.contractId).push(x);
   }
   // Emit each contract's receipts and close before the next tenant's entries,
   // including the common case of a refund and a new deposit on the same day.
   for(const [id,c] of [...contracts].sort((a,b)=>startOf(a[1])-startOf(b[1]))){
     const pid=c.propertyId;
     check(props.has(pid)&&tenants.has(c.tenantId)&&c.periods.length>0&&(c.status==='active'&&c.endIdx==null||c.status==='ended'&&Number.isSafeInteger(c.endIdx))&&Array.isArray(c.moves),'پروندهٔ قرارداد نیاز به بررسی دارد.');
     const periods=H.calendar(ctx,c),startAt=periods[0].at;
     const previous=leaseByPlace.get(pid);
     check(!previous||previous.closed&&previous.last<=startAt&&previous.start<startAt,'قرارداد قبلی باز است یا تاریخ تسویه با قرارداد بعدی هم‌پوشانی دارد.');
     if(c.status==='ended'){
       check(c.endIdx<=periods.at(-1).dues.at(-1).idx,'تاریخ پایان خارج از دورهٔ قرارداد است.');
       for(const v of periods)v.dues=v.dues.filter(d=>d.idx<=c.endIdx);
       check(periods.every(v=>v.dues.length),'قرارداد خاتمه‌یافته بدون سررسید نیازمند بررسی است.');
     }
     const place=events.find(e=>e.id==='p_'+pid);place.at=Math.min(place.at,startAt);
     const receipts=byContract.get(id)||[];
     const plan=H.assign(ctx,periods,receipts);
     let last=plan.dues.at(-1).at;
     plans.set(id,plan);
     periods.forEach((v,i)=>{
       const start=B.localDay(v.dues[0].at);
       const common={start,term:v.dues.length,deposit:v.deposit,property:'p_'+pid};
       if(!i)insert('c_'+id,startAt,'lease',v.rent,{...common,tenant:tenants.get(c.tenantId).name,periods});
       else insert('renew_'+i+'_'+id,v.at,'renew',v.rent,{...common,lease:'c_'+id});
     });
     for(const [qid,q] of cheques){
       if(q.contractId!==id)continue;
       if(q.statusDate)last=Math.max(last,dateOf(q.statusDate));
       const paid=q.status==='cleared',payment=payments.get(q.paymentId);
       check(positive(q.amount)&&(!paid?!q.paymentId:q.kind==='rent'&&payment?.chequeId===qid&&payment.contractId===id&&q.amount===payment.amount&&dateOf(q.statusDate)===dateOf(payment.date)),'رسید چک با قرارداد یا تاریخ وصول تطبیق ندارد.');
       insert('ch_'+qid,startAt,'cheque',q.amount,{property:'p_'+pid,lease:'c_'+id,due:dateOf(q.due),purpose:q.kind,status:paid?'pending':q.status,...(typeof q.bank==='string'&&q.bank.trim()?{bank:q.bank.trim().slice(0,48)}:{}),note:String(q.number||'').slice(0,72)});
     }
     if(periods.length>1)matched.push('تمدید اجاره');
     for(const x of index(c.moves,'گردش ودیعه').values()){
       check((x.holder==='me'||x.holder==='partner'&&!x.bankId)&&!x.legacy,'ودیعه نزد شریک است یا محل نگهداری آن تأیید نشده است. این مبلغ به حساب شخصی اضافه نشد.');
       check(['in','out'].includes(x.dir)&&dateOf(x.date)>=startAt,'گردش ودیعه معتبر نیست.');
       last=Math.max(last,dateOf(x.date));
       if(x.holder==='partner'){
         insert('hp_'+x.id,dateOf(x.date),x.dir==='in'?'deposit':'refund',x.amount,{external:true,holder:'partner',property:'p_'+pid});
         partnerHeldMap.set(pid,partnerHeldMap.get(pid)+(x.dir==='in'?x.amount:-x.amount));
       }else{
         linked(c,x,x.dir==='in'?'deposit':'refund');held.set(pid,held.get(pid)+(x.dir==='in'?x.amount:-x.amount));
       }
     }
     for(const x of receipts){
       const prop=props.get(pid);
       const at=dateOf(x.date);
       last=Math.max(last,at);
       check(positive(x.amount)&&at>=startAt&&x.ownership?.myShare===prop.myShare&&x.ownership.collector===prop.collector&&(!x.chequeId||cheques.get(x.chequeId)?.paymentId===x.id&&cheques.get(x.chequeId)?.status==='cleared'),'سهم یا دورهٔ پرداخت اجاره نیاز به بررسی دارد.');
       if(prop.myShare<100){
         check(x.ownership.partner?.trim()===prop.partner?.trim(),'شریک رسید با مالکیت ملک تطابق ندارد.');
         const incoming=prop.collector==='partner',mine=Math.round(x.amount*prop.myShare/100),other=incoming?mine:x.amount-mine;
         partners.set(pid,B.cashAdd(partners.get(pid),incoming?-other:other));
         const key=JSON.stringify([prop.partner.trim(),x.date.y,incoming]);
         if(!shares.has(key))shares.set(key,new Map());
         const group=shares.get(key);
         if(!group.has(pid))group.set(pid,{rows:[],paid:0});
         group.get(pid).rows.push({at,other});
       }
       linked(c,x,'rent');rent.set(pid,B.cashAdd(rent.get(pid),x.amount));
     }
     leaseByPlace.set(pid,{closed:c.status==='ended',last,start:startAt});
     if(c.status==='ended'){
       check(last<=end,'آخرین سررسید یا تسویهٔ قرارداد پایان‌یافته در آینده است.');
       insert('end_'+id,last,'closeLease',1,{property:'p_'+pid,lease:'c_'+id});
     }
   }
   for(const q of cheques.values())check(contracts.has(q.contractId),'قرارداد چک پیدا نشد.');
   // Amlak records settlements per partner and income year, without a bank leg.
   // All choices are supplied separately by the review UI, never by a backup.
   const settlements=index(p.settlements??[],'تسویه‌های شریک');
   const orderedSettlements=[...settlements].sort((a,b)=>dateOf(a[1].date)-dateOf(b[1].date));
   for(const [id,x] of orderedSettlements){
     const at=dateOf(x.date);
     check(!x.bankId&&['in','out'].includes(x.dir)&&positive(x.amount)&&Number.isSafeInteger(x.year)&&x.year<=x.date.y&&at<=end,'جهت، شناسهٔ بانکی یا زمان تسویهٔ شریک نیاز به بررسی دارد.');
     const incoming=x.dir==='in',partner=x.partner.trim(),group=shares.get(JSON.stringify([partner,x.year,incoming]));
     check(group,'اجارهٔ مربوط به این شریک و سال پیدا نشد.');
     const places=[];
     for(const [pid,g] of group){
       const due=g.rows.reduce((n,r)=>r.at<=at?B.cashAdd(n,r.other):n,0)-g.paid;
       if(due>0)places.push({pid,name:props.get(pid).name,due});
     }
     check(places.reduce((n,r)=>B.cashAdd(n,r.due),0)>=x.amount,'تسویه از ماندهٔ همان سال تا این تاریخ بیشتر است.');
     const available=external?[]:(candidates.get(at+'/'+(incoming?'income':'expense'))||[]).filter(t=>!usedBank.has(t.id));
     const options=available.filter(t=>t.amount===x.amount),smaller=available.filter(t=>t.amount<x.amount);
     const partial=smaller.reduce((n,t)=>Math.min(x.amount,n+t.amount),0)>=x.amount?smaller:[];
     check(external||options.length||partial.length,'برای تسویهٔ '+partner+' در '+[x.date.y,x.date.m+1,x.date.d].join('/')+' ردیف بانکی آزاد با جهت و مبلغ کافی پیدا نشد.');
     const choice=choices.get(id);
     if(!choice&&(!external||places.length>1)){
       return {issues:[external?'ملک مربوط به تسویه یکتا نیست. سهم هر ملک را مشخص کنید.':'ردیف بانکی تسویه را با رسید تطبیق دهید.'],
         pending:{id,at,year:x.year,partner,amount:x.amount,options,partial,incoming,places}};
     }
     const parts=choice?.parts??(places.length===1?[{pid:places[0].pid,amount:x.amount}]:[]);
     check(Array.isArray(parts)&&parts.length,'سهم ملک را مشخص کنید.');
     const seenPlaces=new Set(),partnerParts=[];let total=0;
     for(const part of parts){
       const place=places.find(t=>t.pid===part.pid);
       check(place&&!seenPlaces.has(part.pid)&&positive(part.amount)&&part.amount<=place.due,'سهم ملک تکراری یا بیشتر از ماندهٔ آن است.');
       seenPlaces.add(part.pid);total=B.cashAdd(total,part.amount);
       group.get(part.pid).paid+=part.amount;
       partners.set(part.pid,B.cashAdd(partners.get(part.pid),incoming?part.amount:-part.amount));
       partnerParts.push({property:'p_'+part.pid,amount:part.amount});
     }
     check(total===x.amount,'جمع سهم ملک‌ها با مبلغ تسویه برابر نیست.');
     const legs=[];
     if(external){
       check(!choice?.bank&&!choice?.banks,'در فایل مستقل نمی‌توان گردش بانکی ساخت.');
       legs.push({amount:x.amount});
     }else{
       const ids=choice.banks??[choice.bank];
       check(Array.isArray(ids)&&ids.length&&!(choice.banks&&choice.bank),'ردیف‌های تسویه را بررسی کنید.');
       const eligible=new Map([...options,...partial].map(t=>[t.id,t]));
       for(const key of ids){
         check(eligible.has(key)&&!usedBank.has(key),'ردیف بانکی قبلاً استفاده شده یا با تسویه تطبیق ندارد.');
         usedBank.add(key);legs.push(eligible.get(key));
       }
       check(legs.reduce((n,t)=>B.cashAdd(n,t.amount),0)===x.amount,'جمع ردیف‌های بانکی با مبلغ تسویه برابر نیست.');
     }
     // Allocate in the confirmed order. Never synthesize a bank transaction.
     let cursor=0;
     for(const [i,t] of legs.entries()){
       const eventId=(i?'pl_'+(i+1)+'_':'partner_')+id,allocation=[];
       let left=t.amount;
       while(left){
         const part=partnerParts[cursor],amount=Math.min(left,part.amount);
         allocation.push({property:part.property,amount});left-=amount;part.amount-=amount;
         if(!part.amount)cursor++;
       }
       const data={property:allocation[0].property,settlementYear:x.year,...(incoming?{direction:'in'}:{}),
         ...(allocation.length>1?{partnerParts:allocation}:{}),
         ...(legs.length>1?{split:{id,index:i+1,count:legs.length,total:x.amount}}:{})};
       if(external)data.external=true;
       else{paidByBank.set(eventId,t.id);data.account='a_'+tx.get(t.id).accId}
       insert(eventId,at,'payPartner',t.amount,data);
     }
     matched.push(external?'تسویهٔ شریک خارج از بانک':'تسویهٔ شریک از بانک');
   }
   // The bank balance above already includes the bank flow. Replace the ordinary
   // event, keeping one bank flow and exactly one link to the original row.
   if(usedBank.size){
     let n=0;
     for(const e of events)if(!['income','expense'].includes(e.kind)||!usedBank.has(e.id.slice(2)))events[n++]=e;
     check(events.length-n===usedBank.size,'تطبیق ردیف بانکی تسویه کامل نشد.');
     events.length=n;
   }
   check(links.size===seen.size,'رسید بانکی املاک بدون ثبت متناظر مانده است.');
   const excluded=propertyAccount?bank.get(propertyAccount):0;
   if(propertyAccount){
     check(B.cashValue(excluded)&&excluded>=0,'ماندهٔ حساب نمایندهٔ املاک معتبر نیست.');
     insert('property_offset',end,'propertyMirror',excluded,{account:'a_'+propertyAccount});
     matched.push('حساب نمایندهٔ ملک فقط در ارزش املاک لحاظ شد');
   }
   events.sort((a,b)=>a.at-b.at);
   // Preserve the exchange ledger's within-day ordering without reordering bank rows.
   const time=new Map([...sourceFx.map(x=>[x.id,x.time]),...f.moves.map(m=>['move_'+m.id,m.at??0])]);
   check([...time].every(([id,t])=>Number.isSafeInteger(t)&&(t>=0||t===-1&&id.startsWith('op_'))),'زمان ثبت گردش ارز نامعتبر است.');
   const ordered=events.filter(e=>time.has(e.id)).sort((a,b)=>a.at-b.at||time.get(a.id)-time.get(b.id));
   let i=0;
   events.forEach((e,j)=>{if(time.has(e.id))events[j]=ordered[i++]});
   // Sarafi maintains fractional moving-average cost until display.
   const reference=Object.fromEntries(Object.keys(B.names).map(c=>[c,{units:0,cost:0,gain:0}]));
   for(const x of sourceFx.sort((a,b)=>a.at-b.at||a.time-b.time)){
     const h=reference[x.c];
     if(x.q>0)h.cost+=x.v;
     else{
       check(h.units>=-x.q,'موجودی مبدأ برای فروش یا خرج کافی نیست.');
       const basis=h.cost/h.units*(-x.q);
       if(x.v!==undefined)h.gain+=x.v-basis;
       if(x.dest){reference[x.dest].units+=x.received;reference[x.dest].cost+=basis}
       h.cost=h.units===-x.q?0:h.cost-basis;
     }
     h.units+=x.q;
   }
   const result=replay(events),st=result.state,checks=[];
   function balance(label,before,after,unit='تومان'){
     check(Number.isFinite(before)&&Number.isFinite(after),'ماندهٔ مرجع نامعتبر است.');
     checks.push({label,before,after,unit,ok:before===after});
   }
   for(const [id,n] of bank)balance('حساب '+accounts.get(id).name,id===propertyAccount?0:n,st.cash['a_'+id]);
   let fxValue=0,propValue=0,deposit=0;
   for(const [code,q] of expected){
     balance(B.names[code],q/100,st.qty[code]/100,'واحد');
     const h=reference[code];
     balance('بهای ماندهٔ '+B.names[code],Math.round(h.cost),st.basis[code]);
     balance('سود فروش '+B.names[code],Math.round(h.gain),st.realized[code]);
     fxValue+=prices.has(code)?B.mul(q,prices.get(code)):Math.round(h.cost);
   }
   if(multi)for(const [id,byCurrency] of stock)for(const code of expected.keys()){
     balance(B.names[code]+' · '+locs.get(id).name,(byCurrency.get(code)||0)/100,st.stock[id][code]/100,'واحد');
   }
   balance('ارزش ارز',fxValue,result.summary.foreign);
   if(s.fxSnapshot){
     balance('گزارش قبلی ارز',s.fxSnapshot.target,fxValue);
     if(s.fxSnapshot.lots!=null){
       const lots=s.fxSnapshot.lots,codes=new Set();
       check(Array.isArray(lots),'جزئیات گزارش ارز معتبر نیست.');
       for(const lot of lots){
         check(Object.hasOwn(B.names,lot.code)&&!codes.has(lot.code)&&Number.isFinite(lot.qty)&&lot.qty>=0&&Number.isFinite(lot.base)&&lot.base>=0,'ارز گزارش قبلی تکراری یا نامعتبر است.');
         codes.add(lot.code);
         const qty=st.qty[lot.code];
         check(Math.abs(lot.qty-qty/100)<1e-8&&Math.round(lot.base)===(B.fxValue(st,lot.code)),'مقدار یا ارزش یک ارز با گزارش سرمایه برابر نیست.');
       }
       for(const [c,q] of expected)check(!q||codes.has(c),'یکی از ارزها در گزارش سرمایه وجود ندارد.');
     }
   }
   for(const [id,x] of props){
     const excluded=!!(x.excludeWealth||x.mode==='sold');
     const value=excluded?0:(x.myShare===100?x.value:Math.round(x.value*x.myShare/100));
     propValue+=value;deposit+=held.get(id);
     balance((partners.has(id)?'ارزش سهم من · ':'ارزش ')+x.name,value,st.value['p_'+id]);
     if(partners.has(id))balance((x.collector==='partner'?'طلب از شریک · ':'بدهی به شریک · ')+x.name,Math.abs(partners.get(id)),(x.collector==='partner'?-1:1)*st.partnerDue['p_'+id]);
     balance('ودیعهٔ '+x.name,held.get(id),st.held['p_'+id]);
     if(partnerHeldMap.get(id))balance('ودیعهٔ نزد شریک · '+x.name,partnerHeldMap.get(id),st.partnerHeld?.['p_'+id]||0);
     balance('اجارهٔ '+x.name,rent.get(id),st.rent['p_'+id]);
   }
   if(s.amlakDep?.portfolio){
     const a=s.amlakDep.portfolio;
     check(!s.amlakDep.incomplete&&[a.count,a.covered].every(n=>n===undefined||n===props.size)&&!a.stale,'تعداد یا وضعیت ارزیابی املاک با گزارش قبلی همخوان نیست.');
     balance('گزارش قبلی املاک',a.value,propValue);
   }
   const extra=assess(st,loanReports,stages,plans,contracts,balance,end);
   for(const [id,n] of costClaims)balance('طلب هزینهٔ '+props.get(id).name,n,st.costDue?.['p_'+id]||0);
   const cash=[...bank].filter(([id])=>id!==propertyAccount).reduce((n,[,v])=>B.cashAdd(n,v),0);
   balance('حساب‌ها بدون نمایندهٔ املاک',cash,result.summary.cash);
   const exposureNet=result.summary.prepaid-result.summary.unpaid;
   const net=B.cashAdd(cash,fxValue+propValue+exposureNet-deposit-extra.debt-[...partners.values()].reduce((a,b)=>a+b,0)+[...costClaims.values()].reduce(B.cashAdd,0));
   balance('خالص دارایی',net,result.summary.net);
   const issues=checks.filter(c=>!c.ok).map(c=>c.label+' با ماندهٔ بازسازی‌شده یکسان نیست.');
   return {checks,matched,diff,issues,net,extra,paidByBank,...(issues.length?{}:{events})};
 }
 function assess(st,reports,stages,plans,contracts,balance,end){
   let debt=0;
   const loans=[],leases=[];
   for(const r of reports){
     const l=st.loans[r.loan],next=l.dues.find(x=>x.left>0);
     debt+=r.remaining;
     balance('ماندهٔ اصل '+r.name,r.remaining,l.principal);
     balance('مجموع پرداخت '+r.name,r.amount,l.paid);
     balance('ماندهٔ اقساط '+r.name,r.left,l.dues.reduce((n,x)=>n+x.left,0));
     if(r.interest!==null)balance('سود پرداختی '+r.name,r.interest,l.interest);
     check(r.open.every((d,i)=>d.at===l.dues[i].at&&d.left===l.dues[i].left),'تخصیص قسط به ماه درست انجام نشد.');
     loans.push({name:r.name,paid:l.paid,interest:r.interest,principal:r.principal,left:r.left,remaining:l.principal,next,groups:r.groups,count:l.dues.filter(d=>d.left).length,paidBefore:r.paidBefore});
   }
   for(const t of stages){
     t.balance=st.settlements[t.deal];
     balance('ماندهٔ تسویهٔ '+B.names[t.currency],0,t.balance);
   }
   for(const [id,plan] of plans){
     const c=contracts.get(id),l=c.status==='ended'?st.closed['c_'+id]:st.leases['p_'+c.propertyId];
     if(c.periods.length<2)continue;
     const overdue=rows=>rows.filter(d=>d.at<=end).reduce((sum,d)=>sum+d.left,0);
     const advance=rows=>rows.filter(d=>d.at>end).reduce((sum,d)=>sum+d.amount-d.left,0);
     const last=l.periods.at(-1),first=l.periods[0];
     balance('اجارهٔ دورهٔ تمدید',c.periods.at(-1).rent,l.monthly);
     balance('ودیعهٔ توافق‌شده',c.deposit,l.deposit);
     balance('اجارهٔ سررسیدشدهٔ وصول‌نشده',overdue(plan.dues),overdue(l.dues));
     balance('اجارهٔ پیش‌پرداخت',advance(plan.dues),advance(l.dues));
     leases.push({name:st.places['p_'+c.propertyId],first,last,periods:l.periods,held:c.status==='ended'?0:st.held['p_'+c.propertyId],overdue:overdue(l.dues),advance:advance(l.dues),next:l.dues.find(d=>d.left)});
   }
   return {debt,loans,stages,leases};
 }
 function run(data){
   try{return prepare(data)}catch(e){return {issues:[e.name==='Error'?e.message:'ساختار ورودی کامل نیست.']}}
 }
 return {run,files,dateOf,replay};
})();
if(typeof module!=='undefined')module.exports=Trial;
