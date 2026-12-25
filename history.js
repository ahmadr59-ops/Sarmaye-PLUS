'use strict';
// Extra records for the isolated migration rehearsal. The live books have no
// migration handler and never accept these source-specific event types.
const HistoryTrial=(()=>{
 const B=typeof module==='undefined'?Book:require('./book.js');
 function build(s,f,p,scenario,tx,dt){
   const complex=scenario==='complex';
   if(complex||['loans','badAllocation','simple','unverified'].includes(scenario)){
     const simple=['simple','unverified'].includes(scenario);
     const loan={id:'ln',n:'وام نمونه',active:true,remaining:3150000,inst:2000000,
       principalTotal:5400000,scheduleBaseline:5400000,
       schedule:[0,1,2].map(i=>({id:'due'+i,y:1405,m:7+i,day:5,a:2000000}))};
     s.loans=[loan];
     function payment(id,day,m,principal,interest,dueId){
       const base={loanId:loan.id,installmentId:id,m};
       const amount=principal+interest;
       s.tx.push(tx(id+'a',day,'expense',simple?amount:principal,{...base,nature:simple?'loanUnsplit':'loanPrincipal',dueAllocations:[{dueId,a:amount}]}));
       if(!simple)s.tx.push(tx(id+'b',day,'expense',interest,{...base,nature:'operating'}));
     }
     payment('g1',5,7,1080000,120000,'due0');
     payment('g2',7,7,720000,80000,'due0');
     payment('g3',5,8,450000,50000,'due1');
     if(scenario==='badAllocation')s.tx.at(-2).dueAllocations[0].a++;
     if(simple){
       loan.trackingMode='simple';loan.paidBefore=2;loan.totalInstallments=5;
       loan.bankPrincipal={value:3150000,at:Date.UTC(2026,10,27),basis:basis(loan,s.tx)};
       if(scenario==='unverified')loan.bankPrincipal.basis='stale';
     }
   }
   if(complex||['stages','shortPay'].includes(scenario)){
     const deal=f.deals[0],x=f.fxLinks.fx1;
     for(const t of s.tx.filter(t=>t.transferId==='two')){t.a=600000;t.day=3}
     x.source.a=x.amount=deal.pays[0].amount=600000;
     x.source.date=x.date=deal.pays[0].date=deal.date=dt(3);
     const last=scenario==='shortPay'?790000:800000;
     s.tx.push(tx('part2',6,'expense',last,{isTransfer:true,transferId:'three',fxRef:'fx2',fxVerified:true,fxResult:'settled',sarafiSent:1}),
       tx('mirror2',6,'income',last,{isTransfer:true,transferId:'three',accId:'fx',sarafiSent:1}));
     deal.pays.push({id:'p2',date:dt(6),amount:last});
     f.bridgeDone.fx2=1;
     f.fxLinks.fx2={source:{id:'fx2',kind:'pay',a:last,date:dt(6),rev:0},deal:'d1',payment:'p2',amount:last,date:dt(6)};
   }
   if(complex||['renewed','overlap'].includes(scenario)){
     const c=p.contracts[0];
     c.periods.unshift({sy:1405,sm:6,sd:6,dur:scenario==='overlap'?2:1,rent:6000000,agreedDeposit:120000000});
     const old=s.tx.find(t=>t.id==='dep');
     old.a=c.moves[0].amount=120000000;old.m=6;old.day=6;c.moves[0].date=dt(6,6);
     c.moves.push({id:'extraDep',bankId:'h3',date:dt(6,7),dir:'in',holder:'me',amount:30000000});
     p.payments.push({id:'firstRent',bankId:'h4',contractId:'c1',date:dt(6,7),amount:6000000,ownership:{myShare:100,collector:'me'}});
     s.tx.push(tx('topup',6,'income',30000000,{m:7,amlakSent:1,nature:'deposit',home:{id:'h3',pid:'apt',kind:'deposit'}}),
       tx('oldRent',6,'income',6000000,{m:7,amlakSent:1,home:{id:'h4',pid:'apt',kind:'rent'}}));
   }
 }
 function basis(l,tx){
   const rows=tx.filter(t=>t.loanId===l.id).map(t=>[t.id,t.installmentId,t.a,t.tp,t.y,t.m,t.day,t.accId,t.nature,t.allocations]);
   return JSON.stringify([l.id,l.active,l.paidBefore,l.inst,l.installmentCount,l.schedule,l.historicalUnconfirmed,rows]);
 }
 function loans(ctx,s,bank,first){
   const {check,index,ident,positive,insert,when,end,matched}=ctx;
   const loans=index(s.loans||[],'وام‌ها'),groups=new Map(),reports=[];
   for(const t of s.tx){
     if(!t.loanId){check(!t.installmentId&&!t.dueAllocations&&!['loanPrincipal','loanUnsplit','loanDisbursement'].includes(t.nature),'پرداخت بدون وام مشخص است.');continue}
     check(loans.has(t.loanId)&&bank.has(t.accId)&&!t.isTransfer&&!t.home&&!t.fxRef&&!t.amlakSent&&!t.sarafiSent,'حساب پرداخت وام نیاز به بررسی دارد.');
     if(t.nature==='loanDisbursement'){
       check(t.id===loans.get(t.loanId).disbursementTxId&&t.tp==='income'&&!t.installmentId,'واریز وام با حساب همخوان نیست.');
       continue;
     }
     check(t.tp==='expense'&&ident(t.installmentId)&&['loanPrincipal','operating','loanUnsplit'].includes(t.nature),'نوع پرداخت وام مشخص نیست.');
     const id=t.installmentId;
     if(!groups.has(id))groups.set(id,[]);
     const g=groups.get(id);
     check(g.every(r=>r.loanId===t.loanId&&r.accId===t.accId&&when(r)===when(t)&&r.nature!==t.nature),'اجزای قسط از نظر حساب، تاریخ یا شناسه متفاوت‌اند.');
     g.push(t);
   }
   for(const [id,l] of loans){
     const simple=l.trackingMode==='simple';
     check(l.n?.trim()&&!l.historicalUnconfirmed?.length&&l.schedule?.length>0&&l.schedule.length<=600,'برنامهٔ وام یا سوابق پرداخت کامل نیست.');
     const dues=[...index(l.schedule,'سررسید وام').values()].map(r=>({id:r.id,at:when(r),amount:r.a})).sort((a,b)=>a.at-b.at);
     check(dues.every(d=>positive(d.amount)),'مبلغ سررسید نامعتبر است.');
     const paid=new Map(dues.map(x=>[x.id,0])),payments=[];
     let principal=0,interest=0,amount=0;
     for(const [key,g] of groups){
       if(g[0].loanId!==id)continue;
       const links=g.filter(t=>Array.isArray(t.dueAllocations));
       const total=g.reduce((n,t)=>n+t.a,0),part=g.find(t=>t.nature==='loanPrincipal')?.a||0;
       check(simple?g.length===1&&g[0].nature==='loanUnsplit':!g.some(t=>t.nature==='loanUnsplit'),'تفکیک قسط با نوع وام سازگار نیست.');
       check(links.length===1&&links[0].dueAllocations.reduce((n,x)=>n+x.a,0)===total,'جمع تخصیص قسط با برداشت بانکی برابر نیست.');
       for(const x of links[0].dueAllocations){
         check(positive(x.a)&&paid.has(x.dueId),'سررسید قسط پیدا نشد.');
         paid.set(x.dueId,paid.get(x.dueId)+x.a);
       }
       payments.push({id:key,at:when(g[0]),account:'a_'+g[0].accId,total,part:simple?null:part,allocations:links[0].dueAllocations.map(x=>({id:x.dueId,amount:x.a}))});
       amount+=total;principal+=part;if(!simple)interest+=total-part;
     }
     const open=dues.map(d=>({...d,left:d.amount-paid.get(d.id)}));
     check(open.every(d=>d.left>=0),'بیش از مبلغ سررسید به قسط تخصیص یافته است.');
     const left=open.reduce((n,x)=>n+x.left,0),remaining=simple?(left?l.bankPrincipal?.value:0):l.remaining;
     if(simple&&left)check(l.bankPrincipal?.basis===basis(l,s.tx)&&positive(l.bankPrincipal.at)&&l.bankPrincipal.at<end+day&&payments.every(x=>x.at-day<l.bankPrincipal.at),'ماندهٔ اصل وام تأیید نشده یا بعد از تأیید تغییر کرده است. جمع اقساط جای اصل وام قرار نگرفت.');
     check(Number.isSafeInteger(remaining)&&remaining>=0&&remaining<=left&&(!left||l.active!==false),'ماندهٔ اصل وام با سررسیدها ناسازگار است.');
     const initial=remaining+principal;
     if(!simple)check(initial===(l.scheduleBaseline??l.principalTotal),'جمع اصل پرداختی و مانده با اصل شروع برنامه برابر نیست.');
     const disb=l.disbursementTxId?s.tx.find(t=>t.id===l.disbursementTxId):null;
     if(l.disbursementTxId)check(!simple&&disb?.loanId===id&&disb.nature==='loanDisbursement'&&disb.a===initial&&payments.every(x=>x.at>=when(disb)),'واریز اولیهٔ وام تأیید نشد.');
     const loan='l_'+id;
     insert(loan,disb?when(disb):first,'loanHistory',initial,{name:l.n,dues,principal:simple?null:initial,account:disb?'a_'+disb.accId:null});
     for(const v of payments)insert('lp_'+v.id,v.at,'loanPaid',v.total,{account:v.account,part:v.part,allocations:v.allocations,loan});
     if(simple)insert('lc_'+id,end,'loanCheck',remaining,{loan});
     matched.push('پرداخت‌های '+l.n);
     reports.push({loan,name:l.n,remaining,amount,interest:simple?null:interest,principal:simple?null:principal,left,open,paidBefore:l.paidBefore??0,groups:payments.length});
   }
   return reports;
 }
 const day=86400000;
 function calendar(ctx,c){
   const {check,dateOf,positive}=ctx;
   let last=-1;
   return c.periods.map((p,i)=>{
     const at=dateOf({y:p.sy,m:p.sm,d:p.sd}),start=p.sy*12+p.sm;
     check(start>=last,'دورهٔ تمدید با دورهٔ قبلی هم‌پوشانی دارد. تاریخ شروع تمدید را بررسی کنید.');
     check(positive(p.dur)&&p.dur<=120&&(positive(p.rent)||p.rent===0&&positive(i===c.periods.length-1?c.deposit:p.agreedDeposit)),'مدت یا اجارهٔ دوره معتبر نیست.');
     last=start+p.dur;
     const deposit=i===c.periods.length-1?c.deposit:p.agreedDeposit;
     check(Number.isSafeInteger(deposit)&&deposit>=0,'ودیعهٔ توافق‌شدهٔ دورهٔ قبلی مشخص نیست.');
     const dues=Array.from({length:p.dur},(_,j)=>{
       const idx=start+j+1,y=Math.floor(idx/12),m=idx%12;
       return {idx,at:dateOf({y,m,d:Math.min(p.sd,B.days(y,m+1))}),amount:p.rent};
     });
     return {at,deposit,dues,rent:p.rent};
   });
 }
 function assign(ctx,periods,rows){
   const dues=periods.flatMap(p=>p.dues.map(d=>({...d,left:d.amount}))),splits=new Map();
   for(const r of rows.slice().sort((a,b)=>ctx.dateOf(a.date)-ctx.dateOf(b.date))){
     let left=r.amount,at=ctx.dateOf(r.date),target;
     if(r.target!=null){
       target=dues.find(d=>d.idx===r.target);
       ctx.check(target,'ماه انتخابی برای اجاره در قرارداد وجود ندارد.');
     }else{
       let gap=21*day;
       for(const d of dues)if(d.left&&Math.abs(d.at-at)<gap){target=d;gap=Math.abs(d.at-at)}
     }
     const parts=[];
     for(const d of target?[target,...dues]:dues){
       if(!left)break;
       const amount=Math.min(left,d.left);
       if(amount>0){parts.push({idx:d.idx,amount});left-=amount;d.left-=amount}
     }
     ctx.check(!left,'اعتبار اجاره بیشتر از کل قرارداد است و نیاز به بررسی دارد.');
     splits.set(r.id,parts);
   }
   return {dues,splits};
 }
 return {build,loans,calendar,assign};
})();
if(typeof module!=='undefined')module.exports=HistoryTrial;
