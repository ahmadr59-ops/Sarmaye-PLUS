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
 show(orderName(o),'<p class="rt">مبالغ به تومان</p><div class="preview">'+row('نرخ هر واحد',money(o.rate))+
  (o.fee?row('کارمزد',money(o.fee)):'')+row('مبلغ نهایی',money(o.total))+row(buy?'پرداخت شده':'دریافت شده',money(o.paid))+
  row(buy?'ماندهٔ پرداخت':'ماندهٔ دریافت',left?money(left):'تسویه شده')+row('ارز',o.delivered?'تحویل شده':'در انتظار تحویل')+'</div>'+
  (left?link('form:settle:'+id,buy?'ثبت پرداخت':'ثبت دریافت','primary full mt'):'')+
  (!o.delivered?link('form:deliver:'+id,'ثبت تحویل ارز','secondary full mt'):'')+
  '<h3 class="mt">سوابق معامله</h3>'+items(all.rows.filter(e=>e.id===id||e.order===id)));
}
function settlementForm(k,id){
 const o=all.state.orders[id],pay=k==='settle',buy=o.side==='buy';
 if(!o)return;
 if(pay&&!Object.keys(accounts).length)return needs('newAccount','ابتدا یک حساب آزمایشی بسازید.');
 const title=pay?(buy?'ثبت پرداخت':'ثبت دریافت'):'تأیید تحویل ارز';
 show(title,'<form id="settlement"><p>'+orderName(o)+'</p>'+
  (pay?number('amount','مبلغ به تومان',fa(o.total-o.paid))+select('account','حساب',accounts):
   '<p class="rt">کل ارز '+(buy?'به موجودی شما اضافه':'از موجودی شما کم')+' می‌شود. ماندهٔ حساب بانکی تغییر نمی‌کند.</p>')+
  '<div class="preview" id="effect" aria-live="polite"></div><button class="primary full">'+title+'</button></form>');
 const f=$('#settlement'),out=$('#effect'),eid=crypto.randomUUID();
 let done=false;
 async function preview(commit){
  if(done)return;
  try{
   const event={id:eid,kind:k,order:id,currency:o.currency,at:atNow(),amount:o.total};
   if(pay)Object.assign(event,{account:f.elements.account.value,amount:parse(f.elements.amount.value),paidBefore:o.paid});
   const events=[...record.events,event],next=readBook(events);
   out.innerHTML=impact(next.rows.at(-1))+row('ماندهٔ تسویه',money(o.total-next.state.orders[id].paid));
   if(!commit)return;
   await save(events);done=true;render();orderDetail(id);
  }catch(err){out.innerHTML='<span class="neg">'+esc(err.message)+'</span>'}
 }
 f.oninput=ev=>{formatNumber(ev.target);preview(false)};
 f.onsubmit=ev=>{ev.preventDefault();preview(true)};
 preview(false);
}
