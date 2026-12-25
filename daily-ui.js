'use strict';
function dueChoices(l,index,label){
 const choices={};
 l.schedule.forEach((s,i)=>{
  if(s.paid<s.amount)choices[i]=fa(i+1)+' · '+[s.date.y,s.date.m,s.date.d].map(n=>String(n).replace(/[0-9]/g,x=>fa(+x))).join('/')+' · '+money(s.amount-s.paid)+' تومان';
 });
 return select('dueIndex',label,choices,String(index));
}
function dueRows(l,selectable=false){
 const current=Book.period(l).due;
 return l.schedule.map((s,i)=>{
  const left=s.amount-s.paid;
  const label=fa(i+1)+' · '+stamp(s.date)+(l.variable?' · '+money(s.amount):'');
  const status=left===0?'تسویه':(s.paid?'مانده ':i<current?'سررسیدشده ':'آتی ')+money(left);
  if(selectable&&left>0){
   return '<label class="checkLine between duePick"><span class="right"><input type="checkbox" data-loan-due="'+i+'" data-rem="'+left+'"><span>'+label+'</span></span><b>'+status+'</b></label>';
  }
  return row(label,status);
 }).join('');
}
function canEditPayment(e){
 if(!e||migrationSession||e.kind!=='payment'||e.receipt||e.link)return false;
 if(record.transfer&&record.events.slice(0,record.transfer.count).some(r=>r.id===e.id))return false;
 return true;
}
function editPayment(id){
 const e=all.rows.find(r=>r.id===id);
 if(!canEditPayment(e))return;
 const pos=all.rows.findIndex(r=>r.id===id);
 const laterPays=all.rows.slice(pos+1).filter(r=>r.kind==='payment'&&r.loan===e.loan);
 if(laterPays.some(r=>r.receipt||r.link||record.transfer&&record.events.slice(0,record.transfer.count).some(x=>x.id===r.id))){
  return toast('پرداخت بعدی به پیامک یا سابقهٔ قفل‌شده متصل است. ابتدا آن را بررسی کنید.');
 }
 try{
  const at=atNow();
  const revLater=[...laterPays].reverse().map(r=>({kind:'reverse',target:r.id,id:crypto.randomUUID(),at}));
  const events=[...record.events,...revLater,{kind:'reverse',target:id,id:crypto.randomUUID(),at}];
  payForm(e.loan,null,{e,events,book:readBook(events),laterPays});
 }catch{toast('ابتدا ثبت‌های وابسته را بررسی کنید.')}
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
  row('نرخ هر واحد',money(o.rate))+
  (o.mkt>0?row('نرخ بازار مرجع',money(o.mkt))+row(buy?'صرفه‌جویی خرید':'برتری فروش',signed(mktDiff)):'')+
  (o.fee?row('کارمزد',money(o.fee)+' ('+(o.feeInSettlement!==false?'در تسویه':'جداگانه')+')'):'')+
  row('مبلغ نهایی تسویه',money(o.total))+
  row(buy?'پرداخت شده':'دریافت شده',money(o.paid))+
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
