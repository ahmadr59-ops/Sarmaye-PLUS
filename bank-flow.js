'use strict';
// One bank movement can settle one operation. The inbox and manual correction
// share the same preview and the same append-only commit.
function bankChoices(incoming){
 const s=all.state,choices={};
 if(Object.keys(places).length){
  if(incoming){choices.rent=types.rent;choices.deposit=types.deposit}
  else{choices.repair=types.repair;choices.refund=types.refund}
 }
 if(incoming&&Object.values(s.costDue||{}).some(n=>n>0))choices.recoverCost=types.recoverCost;
 if(Object.values(s.partnerDue).some(n=>incoming?n<0:n>0))choices.payPartner=incoming?'دریافت سهم اجاره از شریک':'پرداخت سهم اجاره به شریک';
 if(incoming)choices.loan='واریز اصل وام جدید';
 else if(Object.values(s.loans).some(l=>Book.period(l).left))choices.payment=types.payment;
 choices[incoming?'sell':'buy']=incoming?types.sell:types.buy;
 if(Object.values(s.orders).some(o=>o.paid<o.total&&(o.side==='sell')===incoming))choices.settle=types.settle;
 return choices;
}
function bankBatch(event,ctx,base=record.events){
 if(!ctx)return [...base,event];
 event.effective=dated(ctx.when,event.at);
 if(ctx.receipt)event.receipt=ctx.receipt;
 if(ctx.old){
  event.replaces=ctx.old.id;event.reclassified=true;
  base=[...base,...[ctx.old.link,ctx.old.id].filter(Boolean).map(target=>({kind:'reverse',id:crypto.randomUUID(),at:event.at,target}))];
 }
 const events=[...base,event];
 const row=readBook(events).rows.find(r=>r.id===event.id);
 if(row.account!==ctx.account||row.diff.flow!==ctx.flow)throw Error('حساب و مبلغ نهایی با گردش بانک برابر نیست. کارمزد و مبلغ را کنترل کنید.');
 return events;
}
function bankDone(ctx){
 if(ctx?.rule)SmsBox.learned(ctx,ctx.account);
}
function canConvert(r){
 return r&&!hidden&&!migrationSession&&['income','expense'].includes(r.kind)&&
  !record.events.slice(0,record.transfer?.count||0).some(x=>x.id===r.id);
}
function convertBank(id,kind=''){
 const r=all.rows.find(x=>x.id===id);
 if(!canConvert(r))return;
 const t=Book.localDay(r.at);
 const ctx={account:r.account,amount:r.amount,flow:r.diff.flow,receipt:r.receipt,old:r,when:[t.y,t.m,t.d].join('/')};
 if(kind)return bankOpen(kind,ctx);
 show('اصلاح نوع ثبت',row(accounts[r.account],signed(ctx.flow))+'<p>ثبت قبلی برگشت می‌خورد و پیامک و مبلغ بانکی حفظ می‌شوند.</p>'+
 select('reason','نوع درست',bankChoices(ctx.flow>0))+'<button id="convertBank" class="primary full mt">ادامه</button>');
 $('#convertBank').onclick=()=>bankOpen($('[name=reason]').value,ctx);
}
function bankOpen(kind,ctx,pre=''){
 if(kind==='loan')return loanForm(ctx);
 if(!['payment','settle','payPartner','recoverCost'].includes(kind))return form(kind,pre,null,ctx);
 const s=all.state,incoming=ctx.flow>0,choices={};
 if(kind==='payment'){
  for(const [id,l] of Object.entries(s.loans))if(Book.period(l).left)choices[id]=esc(l.name);
 }else if(kind==='settle'){
  for(const o of Object.values(s.orders))if(o.paid<o.total&&(o.side==='sell')===incoming)
    choices[o.id]=orderName(o)+' · '+money(o.total-o.paid)+' · '+fd(all.rows.find(r=>r.id===o.id).at,{dateStyle:'short'});
 }else for(const [id,n] of Object.entries(kind==='recoverCost'?s.costDue||{}:s.partnerDue)){
  if(kind==='recoverCost'?n>0:incoming?n<0:n>0)choices[id]=places[id]+' · '+money(Math.abs(n));
 }
 show(types[kind],row(accounts[ctx.account],signed(ctx.flow))+row('تاریخ',esc(ctx.when))+
  select('object','انتخاب مورد',{'':'انتخاب کنید',...choices},pre)+
  '<label>توضیحات (اختیاری)<input type="text" name="bankNote" maxlength="72" autocomplete="off" value="'+esc(ctx.note||'')+'"></label>'+
  '<div id="bankResult" class="preview"></div><button id="bankSubmit" class="primary full" disabled>ادامه</button>');
 const pick=$('[name=object]'),noteIn=$('[name=bankNote]'),btn=$('#bankSubmit'),out=$('#bankResult');
 function preview(){
  const id=pick.value;btn.disabled=true;out.innerHTML='';
  if(!id)return;
  if(kind==='payment'){btn.disabled=false;return}
  try{
   const noteVal=(noteIn?.value||'').trim();
   const e={id:crypto.randomUUID(),at:atNow(),kind,account:ctx.account,amount:ctx.amount,...(noteVal?{note:noteVal}:{})};
   if(kind==='settle')Object.assign(e,{order:id,currency:s.orders[id].currency,paidBefore:s.orders[id].paid});
   else{e.property=id;if(kind==='payPartner')e.direction=incoming?'in':'out'}
   const events=bankBatch(e,ctx);
   out.innerHTML=impact(readBook(events).rows.find(r=>r.id===e.id));
   btn.disabled=false;btn.textContent='تأیید و ثبت';
   return events;
  }catch(err){out.textContent=err.message}
 }
 pick.onchange=preview;preview();
 btn.onclick=async()=>{
  const noteVal=(noteIn?.value||'').trim();
  if(noteVal)ctx.note=noteVal;
  if(kind==='payment')return payForm(pick.value,ctx);
  const events=preview();if(!events)return;
  try{btn.disabled=true;await save(events);bankDone(ctx);render();detail(events.at(-1).id)}
  catch(err){btn.disabled=false;out.textContent=err.message}
 };
}
function rentOffer(ctx,date){
 const candidates=[];
 for(const [property,l] of Object.entries(all.state.leases)){
  if(all.state.owners[property]?.collector==='partner')continue;
  const due=Book.period(l,Book.localDay(date));
  if(!due.arrears||due.installment!==ctx.amount)continue;
  const event={id:crypto.randomUUID(),kind:'rent',at:atNow(),property,lease:l.id,account:ctx.account,amount:ctx.amount,dueIndex:due.index};
  candidates.push({event,label:places[property]+' · '+esc(l.tenant)+' · '+stamp(due.next)});
 }
 // Replay a large journal only for a unique shortcut, never once per property.
 if(candidates.length===1)try{bankBatch(candidates[0].event,ctx)}catch{return []}
 return candidates;
}
function recoverForm(property){
 const due=all.state.costDue?.[property];
 if(!due||hidden)return;
 if(!Object.keys(accounts).length)return needs('newAccount','ابتدا یک حساب بسازید.');
 show(types.recoverCost,'<form id="recover">'+row(places[property],money(due))+select('account','حساب دریافت',accounts)+
 number('amount','مبلغ به تومان',fa(due))+dateInput('when','تاریخ دریافت')+
 '<p>طلب از شریک کاهش پیدا می‌کند. درآمدی ثبت نمی‌شود.</p><div id="problem"></div><button class="primary full mt">ثبت دریافت</button></form>');
 const f=$('#recover');
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const {amount,account,when}=Object.fromEntries(new FormData(f)),at=atNow();
   const event={kind:'recoverCost',id:crypto.randomUUID(),property,account,amount:parse(amount),at,effective:dated(when,at)};
   await save([...record.events,event]);render();propertyDetails(property);
  }catch(err){$('#problem').textContent=err.message}
 };
}
