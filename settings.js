'use strict';
// UI state only. The journal and credentials remain owned by the existing modules.
const Settings245=(()=>{
 const personal='studio.practice.2',sample='studio.sandbox.1';
 let expanded='',opener=null;
 const defaultLabel=slot=>slot===personal?'دفتر شخصی':slot===sample?'دفتر نمونه':slot===vault.plusKey(true)?'نمونهٔ ذخیره‌شده':'دفتر دوم';
 function label(slot=key,withType=false){
  if(migrationSession)return 'دفتر موقت';
  const base=defaultLabel(slot);
  let name='';
  if(!hidden&&!Sections.covered){
   if(slot===key)name=bookAlias();
   else if(slot===personal)name=savedAlias(slot,null);
   else if(slot===vault.plusKey(false)){
    try{name=savedAlias(slot,JSON.parse(vault.current(slot)).transfer)}catch{}
   }
  }
  return name&&name!==base?name+(withType?' · '+base:''):base;
 }
 function scope(allBooks){
  if(!allBooks)return 'فقط '+esc(label(key,true))+' · '+fa(record.events.length)+' ثبت';
  const slots=[personal,vault.plusKey(false),sample,vault.plusKey(true)].filter(k=>vault.current(k)!=null);
  return 'همهٔ دفترهای ذخیره‌شده'+(slots.length?' · '+slots.map(k=>esc(label(k,true))).join('، '):'');
 }
 function books(){
  const trial=!!migrationSession,saved=!!record.transfer;
  let html='<div class="current245">'+I('check',18)+'<span>'+esc(label(key,true))+' · فعال</span></div>';
  if(trial)return html+menuLinks([['leaveMigration','reset','بازگشت به دفتر قبلی'],['migrationReport','import','گزارش انتقال']]);
  const actions=[];
  if(blank&&!record.transfer?.sample&&!hidden)actions.push(['nameBook','settings','نام نمایشی دفتر']);
  if(saved){
   const prev=usePersonal()?personal:sample;
   actions.push(['leavePlus','reset','بازگشت به '+esc(label(prev))],['plusReport','import','گزارش انتقال']);
  }else{
   if(!blank)actions.push(['switch','exchange','بازگشت به '+esc(label(personal))]);
   if(vault.secured()&&vault.current(vault.plusKey(false))!==null)actions.push(['openPlus:import','finance',esc(label(vault.plusKey(false),true))]);
   html+=menuLinks(actions)+'<h3 class="sample245">دفترهای آزمایشی</h3>';
   actions.length=0;
   if(blank)actions.push(['switch','exchange','مشاهدهٔ دفتر نمونه']);
   if(vault.secured()&&vault.current(vault.plusKey(true))!==null)actions.push(['openPlus:example','finance','نمونهٔ ذخیره‌شده']);
   if(!blank)actions.push(['reset','reset','بازنشانی دفتر نمونه']);
  }
  return html+menuLinks(actions);
 }
 function lockStatus(){return !vault.secured()?'قفل غیرفعال':vault.direct()?'ورود بدون رمز فعال است':'قفل فعال · '+delays[lockMinutes()]}
 function view(){
  const trial=!!migrationSession,secure=vault.secured(),theme=getTheme(),saved=!!record.transfer;
  const themes={auto:'خودکار',light:'روشن',dark:'تیره'};
  const themeBar='<div class="themeRow" role="group" aria-label="انتخاب پوسته">'+Object.entries(themes).map(([v,t])=>'<button type="button" aria-pressed="'+(v===theme)+'" data-do="theme:'+v+'">'+t+'</button>').join('')+'</div>';
  const items=[];
  function group(id,ic,title,status,body){
   const head='<span class="art24">'+I(ic,23)+'</span><span class="caption245"><b>'+title+'</b><small>'+status+'</small></span>'+I('next',17);
   items.push(body?'<details class="group245" data-group="'+id+'" '+(expanded===id?'open':'')+'><summary>'+head+'</summary><div class="options245">'+body+'</div></details>':link(id,head,'group245'));
  }
  group('books','finance','مدیریت دفترها',esc(label())+' · فعال',books());
  const security='<span id="lock245">'+lockStatus()+'</span>';
  group('security','lock','امنیت و حریم خصوصی',trial?'پیش‌نمایش موقت':security,menuLinks([
   ...(!trial?[['security','lock',secure?'قفل و ورود سریع':'فعال‌سازی قفل']]:[]),['privacy','hidden','پوشاندن صفحه و مبالغ']
  ]));
  if(!trial)group('backups','backup','پشتیبان و بازیابی',device.status()&&!device.active()?'پشتیبان پوشه نیاز به بررسی دارد':'فایل رمزدار · ارسال دستی ابری');
  if(!trial){
   const data=[['smsSetup245','sms','دریافت و تشخیص پیامک'],['stmtImport','import','ورود صورت‌حساب بانکی']];
   if(!saved)data.push(['intake','restore','انتقال از نسخه‌های قبلی']);
   group('data','import','دریافت اطلاعات','پیامک بانکی و ورود فایل',menuLinks(data)+'<p class="rt">برای تطبیق مانده با بانک به بخش حساب‌ها بروید.</p>');
  }
  group('appearance','settings','نمایش و اعلان‌ها','<span id="theme245">پوستهٔ '+themes[theme]+'</span> · '+fa(displayPrefs().recent)+' تراکنش در خانه',themeBar+menuLinks([
   ...(!trial?[['displayOptions','home','چیدمان خانه و نمایش'],['editAppName','info','نام برنامه روی این دستگاه']]:[]),
   ['alertOptions','bell243','تنظیمات اعلان مرورگر']
  ]));
  if(!trial)group('install','device','نصب و به‌روزرسانی','نسخهٔ ۲۵٫۱ · <span id="offline245">'+PlusOffline.summary()+'</span>',menuLinks([
   ['offline','device','بررسی نسخه و کار آفلاین'],['news','spark','تازه‌های نسخهٔ ۲۵٫۱'],['about','info','دربارهٔ سرمایه پلاس']
  ]));
  return '<div class="settings245 menuGroups">'+items.join('')+'</div><p class="rt menuNote">'+(trial?'این پیش‌نمایش موقت است. تغییرات آن ذخیره نمی‌شود.':!blank||record.transfer?.sample?'اطلاعات دفتر نمونه آزمایشی است.':'داده‌ها روی همین دستگاه‌اند. فایل پشتیبان را جداگانه نگه دارید.')+'</p>';
 }
 function bind(){
  if(page!=='more'){expanded='';return}
  const groups=[...document.querySelectorAll('.settings245 details')];
  for(const d of groups)d.ontoggle=()=>{
   if(!d.isConnected)return;
   if(d.open){
    expanded=d.dataset.group;
    for(const other of groups)if(other!==d)other.open=false;
    if(d.getBoundingClientRect().top<0||d.getBoundingClientRect().bottom>innerHeight-85)d.scrollIntoView({block:'start'});
   }else if(expanded===d.dataset.group)expanded='';
  };
 }
 function applyThemeChoice(value){
  if(!['auto','light','dark'].includes(value))return;
  try{localStorage.setItem(themeKey,value)}catch{return toast('ذخیرهٔ پوسته ممکن نیست.')}
  applyTheme(value);
  for(const button of document.querySelectorAll('.themeRow button')){
   const active=button.dataset.do==='theme:'+value;
   button.setAttribute('aria-pressed',String(active));
   if(active){
    $('#theme245').textContent='پوستهٔ '+button.textContent;
    button.focus({preventScroll:true});
   }
  }
  toast('پوسته ذخیره شد.');
 }
 function permission(){
  const state=typeof Notification==='undefined'?'none':Notification.permission;
  const status={granted:'مجاز',denied:'مسدود در مرورگر',default:'هنوز انتخاب نشده',none:'در این محیط پشتیبانی نمی‌شود'};
  show('اعلان مرورگر','<p class="preview">'+status[state]+'</p><p class="rt">اعلان‌های داخل برنامه از زنگ خانه در دسترس‌اند. مجوز مرورگر به‌تنهایی یادآوری خودکار ایجاد نمی‌کند.</p>'+
   (state==='default'?'<button class="primary full mt" id="permit245">درخواست مجوز</button>':state==='none'?'':'<p class="rt mt">برای تغییر مجوز از تنظیمات اعلان در دستگاه یا مرورگر استفاده کنید.</p>'));
  const btn=$('#permit245');
  if(btn)btn.onclick=async()=>{try{await Notification.requestPermission();if(btn.isConnected&&modal.open&&!studioLocked)permission()}catch{toast('دریافت مجوز ممکن نیست.')}};
 }
 function display(){
  const prefs=displayPrefs();
  const toggle=(id,text)=>'<label class="pref244"><input type="checkbox" name="'+id+'" '+(prefs[id]?'checked':'')+'>'+text+'</label>';
  const fields={quick:'ماندهٔ دو حساب اول',dues:'سررسیدهای بعد از هفتهٔ پیش رو',budget:'خلاصهٔ بودجه',allocation:'ترکیب دارایی‌ها',trend:'تغییرات دوره'};
  show('چیدمان خانه و نمایش','<form id="display244"><p class="rt">این انتخاب‌ها برای همهٔ دفترهای این مرورگر است.</p>'+
   '<div id="preview245" aria-live="polite"></div>'+toggle('large','نوشته‌های درشت‌تر')+toggle('exact','نمایش دقیق اعشار در خلاصه‌ها')+
   '<p class="rt">اگر نمایش اعشار خاموش باشد، خلاصه‌ها به نزدیک‌ترین تومان گرد می‌شوند. جزئیات و خروجی دقیق می‌مانند.</p>'+
   select('recent','تعداد آخرین تراکنش‌ها',{3:'۳',5:'۵',10:'۱۰'},String(prefs.recent))+
   Object.entries(fields).map(([k,t])=>toggle(k,t)).join('')+
   '<div class="save245"><button type="submit" class="primary">ذخیرهٔ نمایش</button><button type="button" class="secondary" id="defaults245">پیش‌فرض</button></div></form>');
  const form=$('#display244'),f=form.elements;
  const value=()=>Object.fromEntries(Object.keys(prefs).map(k=>[k,k==='recent'?Number(f[k].value):f[k].checked]));
  function update(){
   const v=value();
   form.dataset.dirty=String(JSON.stringify(v)!==JSON.stringify(prefs));
   $('#preview245').innerHTML='<small>پیش‌نمایش با مبلغ نمونه</small><b style="font-size:'+(v.large?'1.35':'1.12')+'rem">'+(hidden?'••••':v.exact?'۱۲۳٬۴۵۶٫۸':'۱۲۳٬۴۵۷')+' تومان</b><span>'+[fa(v.recent)+' تراکنش',...Object.keys(fields).filter(k=>v[k]).map(k=>fields[k])].join(' · ')+'</span>';
  }
  update();form.onchange=update;
  $('#defaults245').onclick=()=>{for(const k of Object.keys(prefs))if(k==='recent')f[k].value='3';else f[k].checked=k==='dues';update();toast('برای اعمال پیش‌فرض، ذخیرهٔ نمایش را بزنید.')};
  form.onsubmit=e=>{
   e.preventDefault();
   try{localStorage.setItem(displayKey244,JSON.stringify(value()))}catch{return toast('ذخیرهٔ تنظیمات ممکن نیست.')}
   modal.close();render();$('#view [data-do=displayOptions]')?.focus();toast('تنظیمات نمایش ذخیره شد.');
  };
 }
 let lastAction='';
 document.addEventListener('click',event=>{
  if(!modal.open)lastAction=event.target.closest('.settings245 [data-do]')?.dataset.do||'';
 },true);
 function begin(){
  if(modal.open||page!=='more'||studioLocked)return;
  opener=document.activeElement?.dataset?.do||lastAction;
 }
 function discard(){
  const form=$('#display244[data-dirty=true]');
  if(!form||!modal.open||studioLocked)return false;
  if(!$('#ask245')){
   const ask=document.createElement('div');ask.id='ask245';ask.setAttribute('role','alert');
   ask.innerHTML='<b>تغییرها ذخیره نشده‌اند.</b><div class="actions"><button type="button" class="primary">ادامهٔ ویرایش</button><button type="button" class="secondary">خروج بدون ذخیره</button></div>';
   form.before(ask);form.hidden=true;
   ask.querySelector('.primary').onclick=()=>{ask.remove();form.hidden=false;$('#display244 input').focus()};
   ask.querySelector('.secondary').onclick=()=>modal.close();
  }
  $('#ask245 button').focus();return true;
 }
 // Consume Back inside settings without a pending history.back() on explicit
 // close. Reloading an offline app immediately after closing must remain safe.
 function interceptBack(){
  if(page!=='more'||history.state?.detail24)return false;
  try{history.pushState({section:page,y:scrollY},'')}catch{}
  if(!discard())modal.close();
  return true;
 }
 modal.addEventListener('cancel',e=>{if(discard())e.preventDefault()});
 modal.addEventListener('close',()=>{
  if(modal.open)return;
  if(page==='more'&&!studioLocked){
   const lock=$('#lock245');if(lock)lock.textContent=lockStatus();
   const pill=$('#offline245');if(pill)pill.textContent=PlusOffline.summary();
   if(opener&&!Sections.covered&&document.activeElement===document.body){
    const button=[...document.querySelectorAll('#view [data-do]')].find(el=>el.dataset.do===opener);
    button?.focus({preventScroll:true});
   }
  }
  opener=null;
 });
 return {view,bind,scope,label,begin,interceptBack,discard,permission,display,applyThemeChoice};
})();
