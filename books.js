'use strict';
// Local presentation preferences only. No names, balances or journal contents in this setting.
const Books252=(()=>{
 const personal='studio.practice.2',imported='studio.plus.import.1',demo='studio.sandbox.1',example='studio.plus.example.1';
 const real=[personal,imported],slots=[...real,demo,example],pref='plus.books.252';
 const flags=['hidden','archive'];
 let cache=new Map(),cold=true;
 const clear=()=>cache.clear();
 function info(slot){
  const raw=vault.current(slot);
  if(cache.get(slot)?.raw===raw)return cache.get(slot);
  const r=raw?JSON.parse(raw):{events:[]};
  const item={slot,raw,count:r.events.length,at:r.events.reduce((v,e)=>Math.max(v,e.at),0),transfer:r.transfer,history:!!(r.beforeRestore||r.previous)};
  cache.set(slot,item);return item;
 }
 function prefs(){
  try{const p=JSON.parse(localStorage.getItem(pref));return p&&typeof p==='object'&&!Array.isArray(p)?p:{}}catch{return {}}
 }
 function write(o){
  try{localStorage.setItem(pref,JSON.stringify(o));return true}
  catch{toast('تنظیم دفتر در این مرورگر ذخیره نشد.');return false}
 }
 function state(){
  const o=prefs(),available=real.filter(s=>s===personal||vault.current(s)!=null);
  const full=available.filter(s=>info(s).count);
  // Before 25.2 only the last opened journal was remembered. Preserve that choice
  // until the first manual switch, then keep the primary independent of the active one.
  const primary=available.includes(o.main)?o.main:full.includes(key)?key:full[0]||personal;
  const mode=s=>s===primary?'':flags.includes(o[s])?o[s]:!info(s).count&&key!==s?'empty':'';
  return {o,primary,mode,available,visible:available.filter(s=>!mode(s))};
 }
 function resume(slot){
  const first=cold;cold=false;
  if(!vault.secured())return vault.isPlus(slot)?personal:slot;
  const {primary,o,mode,available}=state();
  if(first&&(o.main===primary||slot===personal&&primary===imported&&!info(personal).count))return primary;
  if(slot===demo||slot===example&&vault.current(example)!=null)return slot;
  if(!available.includes(slot)||flags.includes(mode(slot))||first&&mode(slot)==='empty')return primary;
  return slot;
 }
 function select(slot){
  if(vault.isPlus(slot))localStorage.setItem(plusResume,slot);
  else{localStorage.setItem(preference,slot===personal?'blank':'sample');localStorage.removeItem(plusResume)}
 }
 function open(slot,where='home'){
  if(studioLocked||writing||migrationSession||!slots.includes(slot)||vault.isPlus(slot)&&vault.current(slot)==null)return;
  try{
   select(slot);SmsBox.clear();Sections.clearSearch();
   if(modal.open)modal.close();
   key=slot;blank=slot!==demo;period=30;page=where;load();render();window.scrollTo(0,0);
  }catch{failClosed()}
 }
 function reveal(slot){
  const o=prefs();
  if(flags.includes(o[slot])){delete o[slot];write(o)}
 }
 function restored(slot){
  clear();write({main:slot});open(slot);
 }
 function status(){
  if(migrationSession||!real.includes(key))return Settings245.label();
  const {primary,visible}=state();
  return visible.length>1?Settings245.label()+' · فعال':key===primary?'یک دفتر اصلی':Settings245.label();
 }
 function caption(s){return esc(Settings245.label(s))}
 function stats(s){
  if(hidden)return '••••';
  const d=info(s);
  return fa(d.count)+' ثبت'+(d.at?' · آخرین ثبت '+fd(d.at,{dateStyle:'short'}):'');
 }
 const button=(act,slot,text,cls='secondary')=>link('book252:'+act+':'+slots.indexOf(slot),text,cls);
 function card(s,primary,mode){
  const active=s===key,main=s===primary,muted=!!mode;
  const tag=[main?'اصلی':'',active?'فعال':''].filter(Boolean).join(' و ');
  const action=mode==='empty'?button('open',s,'باز کردن دفتر'):muted?button('return',s,'بازگرداندن'):!active?button('open',s,'باز کردن'):'';
  return '<article class="item252 '+(main?'primary252':'')+'"><div class="top252">'+
   '<span class="mark252">'+I(main?'finance':'list',22)+'</span><div><h3>'+caption(s)+'</h3>'+
   (tag?'<small>'+tag+'</small>':'')+'</div>'+
   button('menu',s,I('dots252',22),'plain more252')+'</div><p>'+stats(s)+'</p>'+
   '<div class="actions252">'+action+(active&&!hidden?link('nameBook','تغییر نام','secondary'):'')+
   (!muted&&!main?button('main',s,'دفتر اصلی شود'):'')+
   (active&&s===imported?link('plusReport','گزارش انتقال','plain'):'')+'</div></article>';
 }
 function manager(){
  if(migrationSession)return;
  const {primary,mode,available,visible}=state();
  const drawer=(flag,label)=>{
   const list=available.filter(s=>mode(s)===flag);
   if(!list.length)return '';
   if(flag==='empty'&&!info(list[0]).history)return button('open',list[0],I('add',18)+'شروع دفتر جداگانه','plain full');
   return '<details class="fold252" data-fold="'+flag+'"><summary>'+label+' · '+fa(list.length)+'</summary>'+
    (flag==='empty'?'<p>برای بررسی سوابق بازگشت، دفتر را باز کنید و به پشتیبان و بازیابی بروید.</p>':'')+
    list.map(s=>card(s,primary,flag)).join('')+'</details>';
  };
  show('مدیریت دفترها','<div id="manager252">'+
   (real.includes(key)?'':'<p class="hint">در حال مشاهدهٔ دفتر آزمایشی هستید.</p>')+
   [primary,...visible.filter(s=>s!==primary)].map(s=>card(s,primary,'')).join('')+
   (visible.length>1?'<p>دفتر اصلی با اجرای دوبارهٔ برنامه باز می‌شود. گزارش هر دفتر جداست.</p>':'')+
   drawer('archive','بایگانی')+drawer('hidden','دفترهای مخفی')+drawer('empty','دفتر بدون ثبت با سابقهٔ بازیابی')+
   link('backups',I('history',18)+'پشتیبان و بازیابی','secondary full mt')+'</div>');
  for(const btn of modal.querySelectorAll('.more252'))btn.setAttribute('aria-label','گزینه‌های '+btn.closest('article').querySelector('h3').textContent);
 }
 function menu(s){
  const {primary,mode}=state(),test=s===example;
  const other=real.find(t=>t!==s&&vault.current(t)!=null&&info(t).count);
  show('گزینه‌های دفتر','<div class="menu252"><h3>'+caption(s)+'</h3><p>'+stats(s)+'</p>'+
   (!test&&!hidden?button('rename',s,'تغییر نام'):'')+
   (vault.secured()?button('backup',s,'پشتیبان همهٔ دفترها'):'')+
   (!test&&s!==primary?(mode(s)&&mode(s)!=='empty'?button('return',s,'بازگرداندن به فهرست'):(
    (mode(s)==='empty'?button('open',s,'باز کردن دفتر خالی'):'')+
    button('hidden',s,'مخفی کردن')+button('archive',s,'بایگانی کردن')+
    '<p>این دو گزینه دفتر را از فهرست روزمره کنار می‌گذارند. اطلاعات در پشتیبان کامل باقی می‌ماند و هر زمان می‌توانید دفتر را بازگردانید.</p>')):'')+
   (s===primary&&other?'<p>برای مخفی کردن یا بایگانی این دفتر، ابتدا دفتر دیگری را اصلی کنید.</p>':'')+
   (vault.secured()&&!hidden&&info(s).raw&&(s!==personal||info(s).count||info(s).history)?button('erase',s,'حذف دفتر','danger'):'')+
   (hidden?'<p>برای مدیریت حذف، نمایش اطلاعات را فعال کنید.</p>':'')+
   link('books251','بازگشت به دفترها','plain')+'</div>');
 }
 function remove(s){
  const item=info(s),{primary,available}=state();
  if(!vault.secured()||hidden||!item.raw||s===demo||s===personal&&!item.count&&!item.history)return;
  const other=available.find(t=>t!==s);
  const next=primary===s?other||personal:primary;
  const replacement=primary===s?'<label class="checkLine"><input type="checkbox" required id="replacement252">'+
   (other&&info(other).count?'«'+caption(other)+'» از این پس دفتر اصلی باشد.':'یک دفتر شخصی خالی به‌عنوان دفتر اصلی باز شود.')+'</label>':'';
  const expected=item.raw,prior=vault.current(next);
  accessForm('حذف دفتر','<div class="item252"><h3>'+caption(s)+'</h3><p>'+stats(s)+'</p></div>'+
   '<p class="rt">همهٔ ثبت‌ها و سوابق بازگشت این دفتر از نسخهٔ فعال روی دستگاه حذف می‌شوند. صندوق پیامک محلی آن هم پاک می‌شود. نسخه‌های پشتیبان قبلی باقی می‌مانند.</p>'+
   button('backup',s,'دریافت پشتیبان پیش از حذف','secondary full')+replacement+
   currentPass()+'<label class="checkLine"><input required type="checkbox" id="consent252">حذف «'+caption(s)+'» را تأیید می‌کنم. این کار بازگشت مستقیم ندارد.</label>',
   'حذف قطعی دفتر',async({old,active,signal})=>{
    if(!active()||writing||hidden||vault.current(next)!==prior||state().primary!==primary)throw Error('وضعیت دفتر تغییر کرده است. دوباره بررسی کنید.');
    writing=true;
    try{await vault.eraseBook(s,expected,old,signal)}finally{writing=false}
    clear();
    const o=prefs();delete o[s];delete o[next];o.main=next;
    write(o);
    let cleaned=true;
    try{localStorage.removeItem('plus.sms.1.'+s);localStorage.removeItem(aliasKey(s,item.transfer))}catch{cleaned=false}
    if(!active()||document.hidden)return lockScreen(false);
    open(key===s?next:key);toast(cleaned?'دفتر از این دستگاه حذف شد.':'دفتر حذف شد. پاک‌سازی تنظیمات محلی کامل نشد.');
   },'حذف انجام نشد. دفترها را دوباره بررسی کنید.');
  $('#accessForm [type=submit]').className='danger full mt';
 }
 function handle(action,n){
  if(migrationSession||studioLocked||writing)return;
  const s=slots[Number(n)],{o,primary,available}=state();
  if(!(available.includes(s)||s===example&&vault.current(s)!=null||s===demo))return;
  if(action==='open'){
   if(available.length>1&&o.main!==primary&&!write({...o,main:primary}))return;
   return open(s);
  }
  if(action==='menu'&&s!==demo)return menu(s);
  if(action==='rename'&&real.includes(s))return nameBook(s);
  if(action==='backup'){backupPage();$('#makeAll')?.click();return}
  if(action==='erase')return remove(s);
  if(!real.includes(s))return;
  if(action==='main'){o.main=s;delete o[s]}
  else if(action==='return'){delete o[s];o.main=primary}
  else if(flags.includes(action)&&s!==primary){o[s]=action;o.main=primary}
  else return;
  if(!write(o))return;
  if(action==='main')return open(s);
  if(key===s&&flags.includes(action))return open(primary);
  render();manager();
 }
 return {info,clear,handle,state,resume,restored,reveal,manager,status};
})();
