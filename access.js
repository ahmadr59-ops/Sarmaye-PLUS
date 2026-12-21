'use strict';
const gate=$('#gate'),shell=$('.shell'),autoKey='studio.auto.4';
const pwField=(id,title,fresh=false)=>'<label>'+title+'<input type="password" dir="ltr" id="'+id+'" required minlength="10" maxlength="256" autocomplete="'+(fresh?'new-password':'current-password')+'"></label>';
const actionBtn=(id,title,css='secondary')=>'<button type="button" class="full mt '+css+'" id="'+id+'">'+title+'</button>';
const issueBox='<p id="accessIssue" class="neg" role="alert"></p>';
const currentPass=()=>pwField('currentPass','رمز برنامه');
const freshPass=title=>pwField('passOne',title,true)+pwField('passTwo','تکرار رمز',true);
const bookLabel=()=>record?.transfer?plusLabel(record.transfer.sample):blank?'دفتر شخصی':'دفتر نمونه';
let device;
let pending,returnAuto=false,downloadUrl;
function releaseFile(){
 if(downloadUrl)URL.revokeObjectURL(downloadUrl);
 downloadUrl=null;
}
modal.addEventListener('close',()=>{
 if(!modal.open){modal.replaceChildren();releaseFile()}
});
function cover(){
 shell.hidden=true;
 leaveMigration(false);
 studioLocked=true;SmsBox.clear();pending?.abort();pending=null;vault?.drop();
 gate.hidden=false;
 if(modal.open)modal.close();
 modal.replaceChildren();releaseFile();
 for(const id of ['nav','title','date','tools','view','notice'])$('#'+id).replaceChildren();
 all=record=raw=renderedEvents=null;accounts={};places={};page='home';
}
function failClosed(){
 cover();
 gate.innerHTML='<div class="panel"><h2>دفتر باز نشد</h2><p>ذخیره‌سازی مرورگر یا اطلاعات دفتر در دسترس نیست. برای جلوگیری از جایگزینی، ثبت متوقف شد.</p></div>';
}
function launch(){
 try{
   if(document.hidden&&vault.secured())return lockScreen(false);
   if(modal.open)modal.close();
   resumePlus();load();studioLocked=false;render();
   gate.replaceChildren();gate.hidden=true;shell.hidden=false;returnAuto=false;
 }catch{failClosed()}
}
function lockScreen(auto=false){
 cover();returnAuto=auto;
 gate.innerHTML='<form class="panel" id="login"><div class="lockSymbol">'+I('hidden',28)+'</div><h1>سرمایه قفل است</h1><p class="rt">ورود به هر سه بخش آزمایشی</p>'+
 pwField('loginPass','رمز برنامه')+issueBox+'<button class="primary full">ورود با رمز</button>'+
 (vault.paired()?actionBtn('deviceLogin','ورود با کلید دستگاه'):'')+actionBtn('lockInstall','نصب و کار آفلاین','plain')+'</form>';
 $('#lockInstall').onclick=()=>PlusOffline.panel();
 $('#login').onsubmit=e=>{e.preventDefault();const pw=$('#loginPass').value;$('#loginPass').value='';enterApp(pw)};
 if($('#deviceLogin'))$('#deviceLogin').onclick=()=>enterApp(null);
 if(!document.hidden)attemptAuto();
}
function attemptAuto(){
 if(!studioLocked||pending||!returnAuto||document.hidden)return;
 returnAuto=false;
 let enabled=false;
 try{enabled=localStorage.getItem(autoKey)==='1'}catch{return}
 if(enabled&&vault.paired())return enterApp(null);
}
async function enterApp(pw){
 if(pw===null&&pending)return;
 if(pending&&pw!==null)try{localStorage.removeItem(autoKey)}catch{}
 pending?.abort();const ctrl=pending=new AbortController();
 returnAuto=false;
 if($('#deviceLogin'))$('#deviceLogin').disabled=true;
 $('#accessIssue').textContent=pw===null?'در انتظار تأیید دستگاه…':'در حال بررسی…';
 try{
   await vault.enter(pw,ctrl.signal);
   if(pending!==ctrl)return;
   pending=null;
   if(document.hidden)return lockScreen(false);
   launch();
 }catch{
   if(pending!==ctrl)return;
   pending=null;
   if(pw===null){
     try{localStorage.removeItem(autoKey)}catch{}
     $('#accessIssue').textContent='ورود تأیید نشد. دوباره کلید دستگاه را امتحان کنید یا با رمز وارد شوید. درخواست خودکار خاموش است.';
   }else $('#accessIssue').textContent='رمز نادرست است یا دفتر خوانده نشد.';
   if($('#deviceLogin'))$('#deviceLogin').disabled=false;
 }
}
function background(){
 if(migrationSession)leaveMigration(!vault?.secured());
 if(!vault?.secured()){
   if($('#accessForm')&&!$('#fileInput')){modal.close();modal.replaceChildren();releaseFile()}
   for(const input of modal.querySelectorAll('input[type=password]'))input.value='';
   if(downloadUrl){modal.close();modal.replaceChildren();releaseFile()}
   return;
 }
 if(!studioLocked)lockScreen(true);
 else if(pending){
   try{localStorage.removeItem(autoKey)}catch{}
   lockScreen(false);
 }
}
document.addEventListener('visibilitychange',()=>document.hidden?background():attemptAuto());
window.addEventListener('pagehide',background);
window.addEventListener('pageshow',()=>{if(!document.hidden)attemptAuto()});
window.addEventListener('storage',e=>{
 if(e.key===vault?.vaultKey||e.key===null){
   cover();location.reload();return;
 }
 if(e.key===key){
   if(vault?.secured())lockScreen(false);
   else if(studioLocked||modal.open||e.key!==key)failClosed();
   else launch();
 }
});
function accessForm(title,html,label,callback,error){
 show(title,'<form id="accessForm">'+html+issueBox+'<button class="primary full mt" type="submit">'+label+'</button></form>');
 const f=$('#accessForm'),send=f.querySelector('[type=submit]'),issue=f.querySelector('#accessIssue');
 const ctrl=new AbortController();
 modal.addEventListener('close',()=>ctrl.abort(),{once:true});
 f.onsubmit=async e=>{
   e.preventDefault();
   if(send.disabled||studioLocked)return;
   const pw=$('#passOne')?.value,old=$('#currentPass')?.value;
   if(pw!==undefined&&(pw.trim().length<10||pw!==$('#passTwo').value)){
     issue.textContent='رمز باید حداقل ۱۰ نویسه باشد و با تکرار آن یکسان باشد.';return;
   }
   send.disabled=true;issue.textContent='در حال بررسی…';
   const active=()=>!studioLocked&&modal.open&&f.isConnected&&!ctrl.signal.aborted;
   try{await callback({pw,old,active,signal:ctrl.signal})}
   catch(e){if(active())issue.textContent=e.name==='Error'&&e.message?e.message:error}
   finally{send.disabled=false}
 };
}
function securityPage(){
 if(!vault.secured()){
   return accessForm('قفل مشترک','<p class="rt hint">هر دو دفتر روی این مرورگر رمزگذاری می‌شوند و با خروج از صفحه قفل می‌شوند. رمز فراموش‌شده قابل بازیابی نیست. ابتدا یک فایل پشتیبان بگیرید.</p>'+
   freshPass('رمز برنامه · حداقل ۱۰ نویسه'),'فعال‌سازی قفل',async({pw,active,signal})=>{
     await vault.enable(pw,key,raw,record,signal);
     if(document.hidden)return lockScreen(false);
     if(!studioLocked){localStorage.setItem(preference,blank?'blank':'sample');load();render();if(active())modal.close();toast('قفل هر سه بخش فعال شد.')}
   },'فعال‌سازی انجام نشد.');
 }
 const paired=vault.paired();
 show('قفل و ورود سریع','<div class="preview">'+row('قفل هر سه بخش','فعال')+row('کلید دستگاه',paired?'فعال':'تنظیم نشده')+'</div>'+
 actionBtn('now','قفل کردن','primary')+
 (paired?'<label class="checkLine mt"><input type="checkbox" id="autoLogin" '+(localStorage.getItem(autoKey)==='1'?'checked':'')+'>درخواست خودکار ورود هنگام باز کردن</label><p class="rt">ممکن است آیفون تأیید «Use Passkey» بخواهد. با لغو یا خطا، درخواست خودکار خاموش می‌شود.</p>'+actionBtn('removeKey','قطع ورود با کلید دستگاه','danger'):
 actionBtn('register','تنظیم ورود با Face ID یا اثر انگشت')+'<p class="rt mt">برای ورود سریع، دستگاه باید از کلید عبور با قابلیت PRF پشتیبانی کند. ورود با رمز همیشه در دسترس است.</p>')+
 actionBtn('rekey','تغییر رمز برنامه'));
 $('#now').onclick=()=>lockScreen(false);
 $('#rekey').onclick=()=>accessForm('تغییر رمز برنامه',currentPass()+freshPass('رمز جدید · حداقل ۱۰ نویسه'),'ذخیرهٔ رمز',async({pw,old,active,signal})=>{
   await vault.change('password',old,pw,signal);if(active()){securityPage();toast('رمز تغییر کرد.')}
 },'رمز فعلی بررسی نشد.');
 if(paired){
   $('#autoLogin').onchange=e=>{try{localStorage.setItem(autoKey,e.target.checked?'1':'0')}catch{e.target.checked=false;toast('ذخیرهٔ تنظیم ممکن نشد.')}};
   $('#removeKey').onclick=()=>accessForm('قطع ورود سریع','<p class="rt hint">کلید از این دفتر جدا می‌شود. حذف آن از دستگاه در تنظیمات دستگاه انجام می‌شود.</p>'+currentPass(),'قطع ورود سریع',async({old,active,signal})=>{
     await vault.change('remove',old,null,signal);localStorage.removeItem(autoKey);if(active())securityPage();
   },'رمز فعلی بررسی نشد.');
 }else $('#register').onclick=()=>accessForm('ساخت کلید دستگاه','<p class="rt hint">ابتدا کلید را روی همین دستگاه بسازید. در مرحلهٔ بعد با رمز برنامه و تأیید دستگاه آن را آزمایش کنید.</p>','ساخت کلید',async({active,signal})=>{
   const info=await Protection.enroll(signal);
   if(active())accessForm('آزمایش کلید',currentPass(),'تأیید با دستگاه',async({old,active,signal})=>{
     localStorage.removeItem(autoKey);
     await vault.change('pair',old,info,signal);
     if(active()){securityPage();toast('کلید فعال شد. ورود خودکار اختیاری است.')}
   },'رمز یا کلید تأیید نشد. ورود با رمز فعال است.');
 },'ساخت کلید لغو شد یا دستگاه پشتیبانی نمی‌کند. از رمز استفاده کنید.');
}
async function recoverDevice(text,pw,active){
 const {books}=await Protection.unlock(pw,text);
 if(!active())return;
 const choices=Object.keys(books).filter(k=>vault.isPlus(k)||['studio.practice.2','studio.sandbox.1'].includes(k));
 show('انتخاب دفتر برای بازیابی',choices.map((k,i)=>actionBtn('recover'+i,vault.isPlus(k)?plusLabel(k===vault.plusKey(true)):k==='studio.practice.2'?'دفتر شخصی':'دفتر نمونه')).join('')+issueBox);
 choices.forEach((k,i)=>$('#recover'+i).onclick=()=>{
   try{
    const r=vault.parse(books[k],k);
    if(vault.isPlus(k))return restorePlus({events:r.events,transfer:r.transfer,savedAt:r.events.at(-1)?.at||Date.now()});
    if(k===key&&blank&&!vault.secured())throw Error('ابتدا برای دفتر شخصی رمز بسازید.');
    if(k!==key)throw Error('ابتدا وارد دفتر انتخابی شوید و دوباره فایل را باز کنید.');
    reviewRestore(r.events,r.events.at(-1)?.at||Date.now(),'نسخهٔ دستگاه');
   }catch(e){if($('#accessIssue'))$('#accessIssue').textContent=e.message}
 });
}
function backupPage(){
 const snap=(id,r,label)=>r?actionBtn(id,label+' · '+fa(r.events.length)+' ثبت'):'';
 show('پشتیبان و بازیابی','<div class="preview">'+row(bookLabel(),fa(record.events.length)+' ثبت')+
 '<p class="rt">مالی، صرافی و املاک در یک فایل</p></div>'+
 actionBtn('makeFile','ساخت پشتیبان رمزدار','primary')+actionBtn('readFile','بررسی فایل و بازیابی')+
 '<p class="rt mt">فایل را بیرون از مرورگر نگه دارید. پاک کردن داده‌های مرورگر، نسخهٔ محلی را هم حذف می‌کند.</p>'+
 (vault.secured()?actionBtn('previousDevice','بررسی نسخهٔ خودکار قبلی')+
 (typeof window.showDirectoryPicker==='function'?'<details><summary>پشتیبان خودکار در پوشه</summary><p class="rt">با اجازهٔ شما، یک فایل رمزدار از همهٔ دفترها اکنون و پس از هر ذخیره در این نشست ساخته می‌شود. بازیابی با رمز برنامه است. فایل‌های قبلی را خودتان مدیریت کنید.</p>'+actionBtn('folder',device.active()?'توقف پشتیبان پوشه':'انتخاب پوشه روی دستگاه')+'<p class="rt" id="folderState">'+esc(device.status())+'</p></details>':'<p class="rt">برای پشتیبان بیرونی از ذخیرهٔ فایل استفاده کنید.</p>'):'')+
 (record.previous||record.beforeRestore?'<h3 class="mt">بازگشت در همین مرورگر</h3><p class="rt">پیش از بازگشت، اختلاف‌ها را می‌بینید.</p>':'')+
 snap('prior',record.previous,'پیش از آخرین تغییر')+snap('undoRestore',record.beforeRestore,'پیش از آخرین بازیابی'));
 if($('#folder'))$('#folder').onclick=async()=>{
   const state=$('#folderState');
   if(device.active()){device.stop();return backupPage()}
   try{await device.choose();if(state.isConnected)backupPage()}
   catch{state.textContent='پوشه انتخاب نشد یا اجازهٔ نوشتن وجود ندارد.'}
 };
 if($('#previousDevice'))$('#previousDevice').onclick=()=>accessForm('نسخهٔ قبلی دستگاه',currentPass(),'بررسی',async({old,active})=>{
   const prev=await device.previous();
   if(!prev)throw Error('هنوز نسخهٔ قبلی ذخیره نشده است.');
   await recoverDevice(prev.text,old,active);
 },'نسخهٔ قبلی باز نشد.');
 if($('#prior'))$('#prior').onclick=()=>reviewRestore(record.previous.events,record.previous.at,'نسخهٔ قبلی');
 if($('#undoRestore'))$('#undoRestore').onclick=()=>reviewRestore(record.beforeRestore.events,record.beforeRestore.at,'قبل از بازیابی');
 $('#makeFile').onclick=()=>accessForm('ساخت پشتیبان رمزدار','<p class="rt hint">'+bookLabel()+' · رمز فایل را جداگانه نگه دارید. بدون آن بازیابی ممکن نیست.</p>'+freshPass('رمز فایل · حداقل ۱۰ نویسه'),'ساخت فایل',async({pw,active})=>{
   const text=await Protection.exportFile(pw,record.events,blank,record.transfer);
   if(text.length>64*1024*1024)throw Error('حجم فایل بیشتر از حد قابل بازیابی است.');
   if(!active())return;
   releaseFile();
   downloadUrl=URL.createObjectURL(new Blob([text],{type:'application/json'}));
   show('فایل آماده است','<p class="rt">رمزگشایی آزمایشی فایل موفق بود. برای نگهداری، فایل را ذخیره کنید.</p><a class="primary full mt fileButton" href="'+downloadUrl+'" download="'+(record.transfer?'Sarmaye-PLUS-'+(record.transfer.sample?'example':'import'):'studio-'+(blank?'practice':'sample'))+'-'+Date.now()+'.json">ذخیرهٔ فایل '+bookLabel()+'</a>');
 },'فایل ساخته نشد.');
 $('#readFile').onclick=()=>accessForm('بررسی فایل','<p class="rt hint">فایل پشتیبان سرمایهٔ آزمایشی یا Sarmaye PLUS را انتخاب کنید. ابتدا نتیجه را می‌بینید.</p><label>فایل پشتیبان<input id="fileInput" type="file" accept=".json,application/json" required></label>'+pwField('currentPass','رمز فایل'),'مقایسه با دفتر',async({old,active})=>{
   const file=$('#fileInput').files[0];
   if(!file||file.size>64*1024*1024)throw Error('فایل باید حداکثر ۶۴ مگابایت باشد.');
   let d;
   try{
     const text=await file.text();
     if(JSON.parse(text)?.format==='studio-journal-1')return await recoverDevice(text,old,active);
     d=await Protection.importFile(old,text)
   }catch{throw Error('رمز درست نیست یا فایل معتبر نیست. دفتر تغییری نکرد.')}
   if(!active())return;
   if(d.kind==='plus')return restorePlus(d);
   if(blank&&!vault.secured())throw Error('ابتدا برای دفتر شخصی رمز بسازید و دوباره فایل را باز کنید.');
   if(record.transfer)throw Error('این پشتیبان مربوط به دفتر PLUS نیست. ابتدا به دفتر قبلی برگردید.');
   if((d.kind==='practice')!==blank)throw Error('این فایل برای '+(blank?'دفتر نمونه':'دفتر شخصی')+' است. ابتدا به همان دفتر بروید.');
   reviewRestore(d.events,d.savedAt,'فایل پشتیبان');
 },'فایل خوانده نشد.');
}
function restoreDetails(existing,incoming,target){
 const rows=eventDifferences(existing,incoming);
 if(!rows.length)return '';
 const titles={onlyHere:'فقط در دفتر فعلی',onlyFile:'فقط در نسخهٔ انتخابی',changed:'تغییر کرده'};
 const fields={account:'حساب',to:'مقصد',amount:'مبلغ',currency:'ارز',kind:'نوع',at:'تاریخ',name:'نام',note:'یادداشت',type:'نوع ملک',quantity:'مقدار',fee:'کارمزد',lease:'قرارداد',loan:'وام',property:'ملک',start:'سررسید',deposit:'ودیعه',target:'ثبت مرتبط',tenant:'مستأجر',receipt:'رسید',term:'مدت',part:'سهم اصل',principal:'ماندهٔ اصل'};
 function line(e,s){
   const title=e.kind==='reverse'?'برگشت ثبت':e.kind==='smsLink'?'تطبیق پیامک':types[e.kind];
   const amount=e.amount==null?'':e.kind==='custody'?' · '+fa(e.amount)+' محل':['relocate','fxCount'].includes(e.kind)?' · '+money(e.amount/100)+' '+esc(names[e.currency]):(fx.includes(e.kind)?' · نرخ ':' · ')+money(e.amount)+' تومان';
   const detail=hidden?'':[s.accounts[e.account],s.places[e.property],s.loans[e.loan]?.name,e.name,names[e.currency],e.note].filter(Boolean).map(esc).join(' · ');
   return '<div>'+esc(title)+' · '+fd(e.at,{dateStyle:'short'})+amount+'</div>'+(detail?'<small>'+detail+'</small>':'');
 }
 return '<details class="restoreDetails"><summary>مشاهدهٔ ریز اختلاف‌ها'+(rows.length>50?' · ۵۰ مورد نخست':'')+'</summary>'+
 rows.slice(0,50).map(r=>'<div class="trialDetail"><b>'+titles[r.type]+'</b>'+
 (r.fields?'<div class="rt">'+[...new Set(r.fields.map(k=>Object.hasOwn(fields,k)?fields[k]:'سایر جزئیات'))].join('، ')+'</div>':'')+
 (r.before?(r.after?'فعلی':'')+line(r.before,all.state):'')+(r.after?(r.before?'انتخابی':'')+line(r.after,target.state):'')+'</div>').join('')+'</details>';
}
function restoreBalances(before,after){
 const fields={cash:'موجودی حساب‌ها',foreign:'ارزش ارزها',property:'ارزش املاک',deposits:'ودیعه‌های قابل استرداد',principal:'اصل وام‌ها',partners:'بدهی به شرکا',receivables:'طلب از شرکا',prepaid:'مطالبات صرافی',unpaid:'بدهی صرافی'};
 const changes=Object.keys(fields).filter(k=>before[k]!==after[k]);
 if(!changes.length)return '';
 const lines=changes.map(k=>row(fields[k],signed(Book.cashAdd(after[k]??0,-(before[k]??0))))).join('');
 const title=before.net===after.net?'خالص دارایی ثابت می‌ماند، اما مانده‌ها تغییر می‌کنند.':'تغییر مانده‌ها پس از بازیابی';
 return '<details class="restoreDetails"'+(before.net===after.net?' open':'')+'><summary>'+title+'</summary><div class="preview"><small>افزایش یا کاهش نسبت به دفتر فعلی، به تومان</small>'+lines+'</div></details>';
}
function reviewRestore(events,at,label){
 const target=vault.validate(events,blank),diff=compareEvents(record.events,events),snapshot=record;
 const body='<p class="rt hint">'+bookLabel()+' · '+label+' · '+fd(at,{dateStyle:'short',timeStyle:'short'})+'</p><div class="preview">'+
 row('فقط در دفتر فعلی',fa(diff.onlyHere))+row('فقط در نسخهٔ انتخابی',fa(diff.onlyFile))+row('با محتوای متفاوت',fa(diff.changed))+
 (!diff.identical&&!diff.onlyHere&&!diff.onlyFile&&!diff.changed?'<p class="rt">ترتیب ثبت‌ها متفاوت است.</p>':'')+
 row('خالص فعلی به تومان',money(all.summary.net))+row('خالص پس از بازیابی',money(target.summary.net))+'</div>'+
 (target.summary.unknown||all.summary.unknown?'<p class="rt">وام‌های با ماندهٔ نامشخص در محاسبه کسر نشده‌اند.</p>':'');
 if(diff.identical)return show('مقایسهٔ دفتر',body+'<p class="mt">هر دو نسخه یکسان‌اند. نیازی به بازیابی نیست.</p>');
 accessForm('تأیید بازیابی',body+restoreBalances(all.summary,target.summary)+restoreDetails(record.events,events,target)+'<p class="rt hint mt">تمام ثبت‌های این دفتر با نسخهٔ انتخابی جایگزین می‌شوند. یک نسخه از وضعیت فعلی برای بازگشت در همین مرورگر می‌ماند.</p><label class="checkLine"><input required type="checkbox">جایگزینی '+bookLabel()+' را تأیید می‌کنم</label>','بازیابی هر سه بخش',async({active})=>{
   if(snapshot!==record)throw Error('مقایسه را تکرار کنید.');
   await save(events,true);
   if(active()){render();backupPage();toast('دفتر بازیابی شد.')}
 },'بازیابی انجام نشد.');
}
(async()=>{
 try{
  device=await deviceStore(localStorage);
  vault=journalStore(device,Protection,Book);
  if(vault.secured())lockScreen(true);else launch();
 }catch{failClosed()}
 $('#bootNotice').remove();
})();
