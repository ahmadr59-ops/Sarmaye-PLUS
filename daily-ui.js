'use strict';
function dueChoices(l,index,label,offset=0){
 const choices={};
 l.schedule.forEach((s,i)=>{
  if(s.paid<s.amount)choices[i]=fa(offset+i+1)+' · '+[s.date.y,s.date.m,s.date.d].map(n=>String(n).replace(/[0-9]/g,x=>fa(+x))).join('/')+' · '+money(s.amount-s.paid)+' تومان';
 });
 return select('dueIndex',label,choices,String(index));
}
function dueRows(l,selectable=false,offset=0){
 const current=Book.period(l).due;
 return l.schedule.map((s,i)=>{
  const left=s.amount-s.paid;
  const label=fa(offset+i+1)+' · '+stamp(s.date)+(l.variable?' · '+money(s.amount):'');
  const status=left===0?'تسویه':(s.paid?'مانده ':i<current?'سررسیدشده ':'آتی ')+money(left);
  if(selectable&&left>0){
   return '<label class="checkLine between duePick"><span class="right"><input type="checkbox" data-loan-due="'+i+'" data-rem="'+left+'"><span>'+label+'</span></span><b>'+status+'</b></label>';
  }
  return row(label,status);
 }).join('');
}
function loanScheduleCards(l,meta,filter='unpaid',loanRows=[]){
 const st=Finance.loanStats(l,meta);
 const now=Book.localDay(),todayK=now.y*10000+now.m*100+now.d;
 const pays=loanRows.filter(r=>r.kind==='payment');
 const rows=[];
 if(filter==='prior'){
  if(!st.paidBefore)return '<p class="empty">سابقهٔ قبل از شروع پیگیری ثبت نشده است.</p>';
  return Array.from({length:st.paidBefore},(_,i)=>
   '<div class="loanDueCard isPrior"><div class="between"><b>قسط '+fa(i+1)+'</b><span class="duePill paid">پرداخت‌شده پیش از ثبت</span></div>'+
   '<small class="captionLine">ثبت‌شده به‌عنوان سابقهٔ تاریخی · بدون تغییر ماندهٔ حساب‌های فعلی</small></div>'
  ).join('');
 }
 l.schedule.forEach((s,i)=>{
  const left=s.amount-s.paid;
  const dk=s.date.y*10000+s.date.m*100+s.date.d;
  const isPaid=left===0;
  const isOver=!isPaid&&dk<todayK;
  const isToday=!isPaid&&dk===todayK;
  const isPart=!isPaid&&s.paid>0;
  if(filter==='unpaid'&&isPaid)return;
  if(filter==='overdue'&&!isOver)return;
  if(filter==='paid'&&!isPaid)return;
  const pillCls=isPaid?'paid':isOver?'late':isToday?'today':isPart?'part':'future';
  const pillTxt=isPaid?'پرداخت‌شده':isOver?'معوق':isToday?'سررسید امروز':isPart?'پرداخت ناقص':'آینده';
  const linked=pays.filter(r=>r.diff?.allocation?.parts?.some(pt=>pt.index===i));
  const receiptHtml=linked.length?'<details class="dueReceipts"><summary>رسید پرداخت ('+fa(linked.length)+')</summary>'+
   linked.map(r=>{
    const alloc=r.diff.allocation;
    const splitTxt=alloc?.part!=null?'اصل '+money(alloc.part)+' · سود '+money(alloc.interest):'بدون تفکیک اصل و سود';
    return '<button type="button" class="dueReceiptRow" data-do="detail:'+r.id+'"><div><b>'+fd(r.at)+' · '+(accounts[r.account]||'حساب')+'</b><small class="captionLine">'+splitTxt+(r.receipt?' · متصل به پیامک':'')+'</small></div><b class="value">'+money(r.amount)+'</b></button>';
   }).join('')+'</details>':'';
  rows.push('<div class="loanDueCard st-'+pillCls+'">'+
   '<div class="between">'+
    '<span class="right">'+(!isPaid?'<input type="checkbox" data-loan-due="'+i+'" data-rem="'+left+'" aria-label="انتخاب قسط '+fa(st.numOf(i))+'">':'')+'<b>قسط '+fa(st.numOf(i))+' · '+stamp(s.date)+'</b></span>'+
    '<span class="duePill '+pillCls+'">'+pillTxt+'</span>'+
   '</div>'+
   '<div class="between dueAmounts"><small>مبلغ قسط: '+money(s.amount)+' تومان</small>'+(isPaid?'<small class="pos">تسویه شد</small>':'<b class="'+(isOver?'neg':'')+'">مانده: '+money(left)+' تومان</b>')+'</div>'+
   (!isPaid?'<div class="dueCardActs"><button type="button" class="secondary" data-pay-due="'+i+'">ثبت پرداخت این قسط</button></div>':'')+
   receiptHtml+'</div>');
 });
 return rows.length?rows.join(''):'<p class="empty">'+(filter==='overdue'?'قسط معوقی وجود ندارد.':filter==='paid'?'هنوز قسطی پرداخت نشده است.':'همهٔ اقساط این بخش تسویه شده‌اند.')+'</p>';
}
function isLockedTransferEvent(id){
 return !!(record.transfer&&record.events.slice(0,record.transfer.count).some(r=>r.id===id));
}
function canEditPayment(e){
 if(!e||migrationSession||e.kind!=='payment')return false;
 if(isLockedTransferEvent(e.id))return false;
 return true;
}
function editPayment(id){
 const e=all.rows.find(r=>r.id===id);
 if(!canEditPayment(e))return;
 const pos=all.rows.findIndex(r=>r.id===id);
 const laterPays=all.rows.slice(pos+1).filter(r=>r.kind==='payment'&&r.loan===e.loan);
 if(laterPays.some(r=>isLockedTransferEvent(r.id))){
  return toast('پرداخت بعدی جزو سوابق قفل‌شدهٔ انتقال است. ابتدا آن را بررسی کنید.');
 }
 try{
  const at=atNow();
  const revLater=[...laterPays].reverse().flatMap(r=>[r.link,r.id].filter(Boolean).map(target=>({kind:'reverse',target,id:crypto.randomUUID(),at})));
  const revSelf=[e.link,id].filter(Boolean).map(target=>({kind:'reverse',target,id:crypto.randomUUID(),at}));
  const events=[...record.events,...revLater,...revSelf];
  payForm(e.loan,null,{e,events,book:readBook(events),laterPays});
 }catch{toast('ابتدا ثبت‌های وابسته را بررسی کنید.')}
}
function unassignPayment(id){
 const e=all.rows.find(r=>r.id===id);
 if(!canEditPayment(e))return;
 const pos=all.rows.findIndex(r=>r.id===id);
 const laterPays=all.rows.slice(pos+1).filter(r=>r.kind==='payment'&&r.loan===e.loan);
 if(laterPays.some(r=>isLockedTransferEvent(r.id))){
  return toast('پرداخت بعدی جزو سوابق قفل‌شدهٔ انتقال است.');
 }
 confirm('تبدیل به هزینهٔ عادی','مبلغ و ماندهٔ حساب بانکی تغییر نمی‌کند، پیامک بانکی حفظ می‌شود و این قسط دوباره باز می‌شود.'+(laterPays.length?' '+fa(laterPays.length)+' پرداخت بعدی نیز بازمحاسبه می‌شوند.':''),async()=>{
  const at=atNow();
  const revLater=[...laterPays].reverse().flatMap(r=>[r.link,r.id].filter(Boolean).map(target=>({kind:'reverse',target,id:crypto.randomUUID(),at})));
  const revSelf=[e.link,id].filter(Boolean).map(target=>({kind:'reverse',target,id:crypto.randomUUID(),at}));
  const newExpId=crypto.randomUUID();
  const exp={id:newExpId,kind:'expense',at,effective:e.at,account:e.account,amount:e.amount,category:'اقساط و کارمزد بانکی',note:e.note||('قسط '+(all.state.loans[e.loan]?.name||'وام')),...(e.receipt?{receipt:e.receipt}:{})};
  const events=[...record.events,...revLater,...revSelf,exp];
  let runBook=readBook(events);
  for(const orig of laterPays){
   const curLoan=runBook.state.loans[e.loan];
   const curP=Book.period(curLoan);
   const idx=orig.dueIndex!=null&&curLoan.schedule[orig.dueIndex]?.paid<curLoan.schedule[orig.dueIndex]?.amount?orig.dueIndex:curP.index;
   const keepMulti=Array.isArray(orig.dueIndices)&&orig.dueIndices.length>1&&orig.dueIndices.every(i=>curLoan.schedule[i]?.paid<curLoan.schedule[i]?.amount);
   const replay={id:crypto.randomUUID(),kind:'payment',at,effective:orig.at,replaces:orig.id,loan:e.loan,account:orig.account,amount:orig.amount,paidBefore:curLoan.paid,dueIndex:keepMulti?orig.dueIndices[0]:idx,...(keepMulti?{dueIndices:orig.dueIndices}:{}),...(orig.settleEarly?{settleEarly:true}:{}),coverNext:orig.coverNext,...(orig.excessMode?{excessMode:orig.excessMode}:{}),...(orig.receipt?{receipt:orig.receipt}:{}),...(orig.note?{note:orig.note}:{}),...(orig.part!=null&&curLoan.principal!==null?{part:Math.min(orig.part,curLoan.principal)}:{})};
   events.push(replay);
   runBook=readBook(events);
  }
  await save(events);render();detail(newExpId);
 });
}
function orderName(o){
 return (o.side==='buy'?'خرید ':'فروش ')+money(o.quantity/100)+' '+names[o.currency]+(o.loc?' · '+esc(all.state.locations[o.loc]):'');
}
function orderPanel(){
 const open=Object.values(all.state.orders).filter(o=>!o.delivered||o.paid!==o.total);
 if(!open.length)return '';
 return panel('معامله‌های باز',open.map(o=>link('orderDetail:'+o.id,'<div>'+orderName(o)+'<small class="captionLine">'+(o.delivered?'تحویل شده':'در انتظار تحویل')+'</small></div><span class="right">'+(o.paid===o.total?'تسویه شده':'مانده '+money(o.total-o.paid))+I('next',16)+'</span>','block between')).join(''));
}
function orderDetail(id){
 const o=all.state.orders[id];if(!o)return;
 const left=o.total-o.paid,buy=o.side==='buy';
 const over=left<0;
 const mktDiff=o.mkt>0?Math.round((o.quantity/100)*(buy?o.mkt-o.rate:o.rate-o.mkt)):0;
 const deliverRow=o.delivered?all.rows.find(e=>e.kind==='deliver'&&e.order===id):null;
 show(orderName(o),'<p class="rt">مبالغ به تومان</p><div class="preview">'+
  (o.party?row('طرف معامله',esc(o.party)):'')+
  row('مقدار سفارش',money(o.quantity/100)+' '+esc(o.currency))+
  row('موجودی فعلی دفتر',money((all.state.qty[o.currency]||0)/100)+' '+esc(o.currency))+
  row('نرخ هر واحد',money(o.rate)+' تومان')+
  (o.mkt>0?row('نرخ بازار مرجع',money(o.mkt))+row(buy?'صرفه‌جویی خرید':'برتری فروش',signed(mktDiff)):'')+
  (o.fee?row('کارمزد',money(o.fee)+' ('+(o.feeInSettlement!==false?'در تسویه':'جداگانه')+')'):'')+
  row('مبلغ نهایی تسویه',money(o.total))+
  row(buy?(o.delivered?'پرداخت شده':'پیش‌پرداخت تا تحویل'):'دریافت شده',money(o.paid)+' تومان')+
  row(over?(buy?'اضافه‌پرداخت':'اضافه‌دریافت'):buy?'ماندهٔ پرداخت':'ماندهٔ دریافت',left===0?'تسویه شده':money(Math.abs(left)))+
  row('ارز',o.delivered?'تحویل شده'+(o.doneAt?' · '+fd(o.doneAt,{dateStyle:'short'}):''):'در انتظار تحویل')+
  (o.note?'<small class="rt">'+esc(o.note)+'</small>':'')+
  '</div>'+
  (left>0?link('form:settle:'+id,buy?'ثبت پرداخت':'ثبت دریافت','primary full mt'):'')+
  (over?link('form:settleRefund:'+id,'تسویهٔ '+(buy?'اضافه‌پرداخت':'اضافه‌دریافت'),'primary full mt'):'')+
  (!o.delivered?link('form:deliver:'+id,'ثبت تحویل ارز','secondary full mt'):'')+
  '<div class="actions">'+link('orderEdit:'+id,'ویرایش معامله','secondary')+link('dealShare:'+id,'اشتراک‌گذاری رسید','secondary')+
  (o.delivered&&deliverRow?link('undoDeliver:'+deliverRow.id,'لغو تحویل ارز','plain'):'')+'</div>'+
  '<h3 class="mt">سوابق معامله</h3>'+items(all.rows.filter(e=>e.id===id||e.order===id)));
}
function settlementForm(k,id){
 const o=all.state.orders[id],isRefund=k==='settleRefund',pay=k==='settle'||isRefund,buy=o.side==='buy';
 if(!o)return;
 const hasAccounts=Object.keys(accounts).length>0;
 const title=isRefund?('تسویهٔ '+(buy?'اضافه‌پرداخت':'اضافه‌دریافت')):pay?(buy?'ثبت پرداخت':'ثبت دریافت'):'تأیید تحویل ارز';
 const rem=isRefund?Math.max(0,o.paid-o.total):Math.max(0,o.total-o.paid);
 const separateFee=!pay&&o.feeInSettlement===false&&o.fee>0;
 show(title,'<form id="settlement"><p>'+orderName(o)+'</p>'+
  (pay?number('amount','مبلغ به تومان',fa(rem))+
   (hasAccounts?select('account','حساب',accounts):'<p class="rt">حساب بانکی ثبت نشده؛ به‌عنوان تسویهٔ خارج از بانک ثبت می‌شود.</p>')+
   '<label class="checkLine"><input type="checkbox" name="external" '+(hasAccounts?'':'checked disabled')+'>تسویه خارج از حساب‌های بانکی دفتر</label>'+
   '<label>شماره پیگیری / کارت مرجع<input name="ref" maxlength="64"></label>'+
   (isRefund?'':'<label class="checkLine" id="overPayBox" hidden><input type="checkbox" name="allowOver">ثبت مبلغ بیشتر از مانده (اضافه‌پرداخت / اضافه‌دریافت)</label>'):
   '<p class="rt">کل ارز '+(buy?'به موجودی شما اضافه':'از موجودی شما کم')+' می‌شود.'+(separateFee?' کارمزد جداگانه '+money(o.fee)+' تومان ثبت می‌شود.':' ماندهٔ حساب بانکی تغییر نمی‌کند.')+'</p>'+
   (separateFee&&hasAccounts?select('account','حساب کسر کارمزد',{'':'خارج از حساب‌های دفتر',...accounts}):''))+
  dateInput('when',pay?'تاریخ تسویه':'تاریخ تحویل / تأیید ارز')+
  '<label>یادداشت<input name="note" maxlength="72"></label>'+
  '<div class="preview" id="effect" aria-live="polite"></div><button class="primary full">'+title+'</button></form>');
 const f=$('#settlement'),out=$('#effect'),eid=crypto.randomUUID();
 let done=false;
 async function preview(commit){
  if(done)return;
  try{
   const v=new FormData(f),at=atNow(),eff=dated(String(v.get('when')),at);
   const event={id:eid,kind:pay?'settle':'deliver',order:id,currency:o.currency,at,...(eff===at?{}:{effective:eff}),amount:o.total,note:String(v.get('note')||'').trim()};
   if(pay){
    const amt=parse(String(v.get('amount')));
    const ext=!hasAccounts||!!f.elements.external?.checked;
    if(!isRefund&&$('#overPayBox'))$('#overPayBox').hidden=amt<=Math.max(0,o.total-o.paid);
    Object.assign(event,{amount:amt,paidBefore:o.paid,ref:String(v.get('ref')||'').trim(),...(isRefund?{refundOver:true}:{}),...(f.elements.allowOver?.checked?{allowOver:true}:{}),...(ext?{external:true}:{account:f.elements.account.value})});
   }else if(separateFee){
    const acc=f.elements.account?.value||'';
    if(acc)event.account=acc;else event.external=true;
   }
   const events=[...record.events,event],next=readBook(events);
   const after=next.state.orders[id];
   out.innerHTML=impact(next.rows.at(-1))+row('ماندهٔ تسویه',after.total===after.paid?'تسویه شده':money(Math.abs(after.total-after.paid))+(after.paid>after.total?' (اضافه)':''));
   if(!commit)return;
   await save(events);done=true;render();orderDetail(id);
  }catch(err){out.innerHTML='<span class="neg">'+esc(err.message)+'</span>'}
 }
 f.oninput=ev=>{
  if(ev.target.name==='external'&&f.elements.account)f.elements.account.closest('label').hidden=ev.target.checked;
  formatNumber(ev.target);preview(false);
 };
 f.onsubmit=ev=>{ev.preventDefault();preview(true)};
 preview(false);
}
