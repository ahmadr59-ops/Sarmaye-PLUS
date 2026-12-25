'use strict';
const gate=$('#gate'),shell=$('.shell'),autoKey='studio.auto.4';
const pwField=(id,title,fresh=false)=>'<label>'+title+'<input type="password" dir="ltr" id="'+id+'" required minlength="10" maxlength="256" autocomplete="'+(fresh?'new-password':'current-password')+'"></label>';
const actionBtn=(id,title,css='secondary')=>'<button type="button" class="full mt '+css+'" id="'+id+'">'+title+'</button>';
const issueBox='<p id="accessIssue" class="neg" role="alert"></p>';
const currentPass=()=>pwField('currentPass','رمز برنامه');
const freshPass=title=>pwField('passOne',title,true)+pwField('passTwo','تکرار رمز',true);
const bookLabel=()=>record?.transfer?plusLabel(record.transfer.sample):blank?'دفتر شخصی':'دفتر نمونه';
// Only the chosen interval persists. The unlock session and its deadline stay in memory.
const delayKey='plus.lockMinutes.1';
const delays={'0':'فوری','1':'بعد از ۱ دقیقه','5':'بعد از ۵ دقیقه','15':'بعد از ۱۵ دقیقه'};
function lockMinutes(){
 try{
  const value=localStorage.getItem(delayKey);
  if(Object.hasOwn(delays,value))return Number(value);
 }catch{}
 return 0;
}
function delayField(initial=lockMinutes()){
 return '<label class="lockDelay">قفل پس از رفتن به برنامهٔ دیگر<select id="lockDelay">'+
  Object.entries(delays).map(([key,title])=>'<option value="'+key+'" '+(Number(key)===initial?'selected':'')+'>'+title+'</option>').join('')+
  '</select></label><p class="rt delayHint" id="delayHint" hidden>تا پایان این زمان، هرکس به گوشیِ باز دسترسی داشته باشد می‌تواند بدون رمز به دفتر برگردد.</p>';
}
function delayHint(){
 $('#delayHint').hidden=$('#lockDelay').value==='0';
}
function rememberDelay(value){
 if(!Object.hasOwn(delays,value))return false;
 try{localStorage.setItem(delayKey,value);return true}catch{return false}
}
let away=null;
function clearAway(){
 if(away)clearTimeout(away.timer);
 away=null;
}
function expired(state){
 // Background timers can be suspended. Re-check both clocks before revealing the UI.
 const elapsed=Date.now()-state.wall,active=performance.now()-state.mono;
 return !(elapsed>=0&&active>=0&&Math.max(elapsed,active)<Math.min(state.limit,lockMinutes()*60000));
}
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
 clearAway();
 shell.hidden=true;
 leaveMigration(false);
 studioLocked=true;MarketBoard.pause();SmsBox.clear();pending?.abort();pending=null;vault?.drop();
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
 const hasBio=vault.paired();
 const appTitle=(typeof getAppName==='function'&&getAppName())||'سرمایه پلاس';
 const delayDetails='<details id="loginDelayBox" class="loginOptions"><summary>زمان قفل خودکار · '+delays[String(lockMinutes())]+'</summary>'+delayField()+'</details>';
 gate.innerHTML='<form class="panel" id="login">'+
  '<div class="lockSymbol">'+I(hasBio?'faceid':'hidden',30)+'</div>'+
  '<h1>'+esc(appTitle)+'</h1>'+
  '<p class="rt loginSub">'+(hasBio?'دفتر رمزدار شما قفل است':'برای باز کردن دفتر رمز را وارد کنید')+'</p>'+
  (hasBio?
   '<button type="button" class="full mt primary faceIdBtn" id="deviceLogin">'+I('faceid',22)+'ورود با Face ID / اثر انگشت</button>'+
   issueBox+
   '<details id="passFallback" class="loginMore"><summary>ورود با رمز برنامه</summary>'+
    pwField('loginPass','رمز برنامه')+
    '<button type="submit" class="full secondary">ورود با رمز</button>'+
    delayDetails+
   '</details>':
   pwField('loginPass','رمز برنامه')+
   issueBox+
   '<button type="submit" class="full primary">ورود با رمز</button>'+
   delayDetails)+
  actionBtn('lockInstall','نصب و کار آفلاین','plain')+'</form>';
 delayHint();
 $('#lockDelay').onchange=()=>{
  delayHint();
  const sum=$('#loginDelayBox summary');
  if(sum)sum.textContent='زمان قفل خودکار · '+delays[$('#lockDelay').value];
 };
 $('#lockInstall').onclick=()=>PlusOffline.panel();
 $('#login').onsubmit=e=>{e.preventDefault();const pw=$('#loginPass').value;$('#loginPass').value='';enterApp(pw,false)};
 if($('#deviceLogin'))$('#deviceLogin').onclick=()=>enterApp(null,false);
 if(!document.hidden)attemptAuto();
}
function attemptAuto(){
 if(!studioLocked||pending||!returnAuto||document.hidden)return;
 returnAuto=false;
 let enabled=false;
 try{enabled=localStorage.getItem(autoKey)==='1'}catch{return}
 if(enabled&&vault.paired())return enterApp(null,true);
}
const failKey='plus.loginFails.1';
function readFails(){try{const x=JSON.parse(localStorage.getItem(failKey)||'{}');return {count:Number(x.count)||0,until:Number(x.until)||0}}catch{return {count:0,until:0}}}
function writeFails(v){try{if(v.count<=0)localStorage.removeItem(failKey);else localStorage.setItem(failKey,JSON.stringify(v))}catch{}}
// Keep everything before vault.enter() 100% synchronous so iOS preserves Face ID user activation!
async function enterApp(pw,fromAuto=false){
 if(pw===null&&pending)return;
 if(pw!==null){
  const f=readFails(),wait=Math.ceil((f.until-Date.now())/1000);
  if(wait>0){$('#accessIssue').textContent='تلاش‌های ناموفق زیاد بوده است. '+fa(wait)+' ثانیه صبر کنید.';return}
 }
 const choice=$('#lockDelay').value;
 $('#lockDelay').disabled=true;
 pending?.abort();const ctrl=pending=new AbortController();
 returnAuto=false;
 if($('#deviceLogin'))$('#deviceLogin').disabled=true;
 $('#accessIssue').textContent=pw===null?'در انتظار تأیید Face ID…':'در حال بررسی…';
 try{
   await vault.enter(pw,ctrl.signal);
   if(pending!==ctrl)return;
   pending=null;
   writeFails({count:0,until:0});
   if(document.hidden)return lockScreen(false);
   const saved=Number(choice)===lockMinutes()||rememberDelay(choice);
   launch();
   if(!saved)toast('ذخیرهٔ زمان قفل ممکن نشد. تنظیم قبلی باقی ماند.');
 }catch(err){
   if(pending!==ctrl)return;
   pending=null;
   $('#lockDelay').disabled=false;
   if(pw===null){
      if($('#passFallback'))$('#passFallback').open=true;
      if(fromAuto&&err?.name==='NotAllowedError'){
        $('#accessIssue').textContent='برای ورود سریع، دکمهٔ «ورود با Face ID» را لمس کنید.';
      }else{
        $('#accessIssue').textContent=err?.name==='Error'&&err.message?err.message:'تأیید Face ID انجام نشد. دوباره تلاش کنید یا با رمز وارد شوید.';
      }
   }else{
      const prev=readFails(),count=prev.count+1;
      const secs=count>=8?120:count>=7?60:count>=6?30:count>=5?10:0;
      writeFails({count,until:secs?Date.now()+secs*1000:0});
      $('#accessIssue').textContent=secs?'رمز نادرست است. برای امنیت، '+fa(secs)+' ثانیه صبر کنید.':'رمز نادرست است یا دفتر خوانده نشد.';
   }
   if($('#deviceLogin'))$('#deviceLogin').disabled=false;
 }
}
function background(leaving=false){
 SmsBox.forgetUndo();
 for(const button of modal.querySelectorAll('.smsOriginal [aria-expanded="true"]'))button.click();
 document.documentElement.classList.add('plusAway');
 for(const field of document.querySelectorAll('input[type=password]'))field.value='';
 if(migrationSession)leaveMigration(true);
 if(!vault?.secured()){
   if($('#accessForm')&&!$('#fileInput')){modal.close();modal.replaceChildren();releaseFile()}
   if(downloadUrl){modal.close();modal.replaceChildren();releaseFile()}
   return;
 }
 if(studioLocked){
   if(pending){
    lockScreen(false);
   }
   if($('#lockDelay')){$('#lockDelay').value=String(lockMinutes());delayHint()}
   return;
 }
 const limit=lockMinutes()*60000;
 if(leaving||!limit||away&&expired(away))return lockScreen(true);
 if(away)return;
 const state=away={wall:Date.now(),mono:performance.now(),limit};
 state.timer=setTimeout(()=>{if(away===state)lockScreen(true)},limit);
}
function foreground(){
 if(document.hidden)return;
 const returning=!!away;
 if(away&&expired(away))lockScreen(true);
 clearAway();
 document.documentElement.classList.remove('plusAway');
 if(studioLocked)attemptAuto();
 else if(returning)SmsBox.pull();
}
document.addEventListener('visibilitychange',()=>document.hidden?background():foreground());
window.addEventListener('pagehide',()=>background(true));
window.addEventListener('pageshow',foreground);
window.addEventListener('storage',e=>{
 if(e.key===delayKey){
   if(away&&expired(away))lockScreen(true);
   if($('#lockDelay')&&!pending){$('#lockDelay').value=String(lockMinutes());delayHint()}
   return;
 }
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
   accessForm('قفل مشترک','<p class="rt hint">هر دو دفتر روی این مرورگر رمزگذاری می‌شوند و پس از بستن کامل برنامه قفل می‌شوند. رمز فراموش‌شده قابل بازیابی نیست. ابتدا یک فایل پشتیبان بگیرید.</p>'+
   freshPass('رمز برنامه · حداقل ۱۰ نویسه')+delayField(localStorage.getItem(delayKey)===null?5:lockMinutes()),'فعال‌سازی قفل',async({pw,active,signal})=>{
     const delay=$('#lockDelay').value;
     await vault.enable(pw,key,raw,record,signal);
     rememberDelay(delay);
     if(document.hidden)return lockScreen(false);
     if(!studioLocked){localStorage.setItem(preference,blank?'blank':'sample');load();render();if(active())modal.close();toast('قفل هر سه بخش فعال شد.')}
   },'فعال‌سازی انجام نشد.');
   delayHint();$('#lockDelay').onchange=delayHint;return;
 }
 const paired=vault.paired();
 const modeLabel=paired?(vault.bioMode()==='idb'?'فعال · کلید امن دستگاه':'فعال · سخت‌افزاری (PRF)'):'تنظیم نشده';
 show('قفل و ورود سریع','<div class="preview">'+row('قفل هر سه بخش','فعال')+row('Face ID / اثر انگشت',modeLabel)+'</div>'+
 delayField()+'<p class="rt">بستن کامل یا بارگذاری مجدد برنامه همیشه به ورود نیاز دارد.</p>'+
 actionBtn('now','قفل کردن','primary')+
 (paired?'<label class="checkLine mt"><input type="checkbox" id="autoLogin" '+(localStorage.getItem(autoKey)==='1'?'checked':'')+'>درخواست خودکار هنگام باز کردن</label><p class="rt">در آیفون به دلیل سیاست امنیتی iOS، باز کردن قفل با یک لمس روی دکمهٔ Face ID انجام می‌شود.</p>'+actionBtn('removeKey','قطع ورود با Face ID','danger'):
 actionBtn('register','فعال‌سازی ورود با Face ID یا اثر انگشت')+'<p class="rt mt">پشتیبانی از کلید سخت‌افزاری (PRF) روی iOS 18+ و کلید امن غیرقابل‌استخراج روی تمام نسخه‌های آیفون و اندروید. ورود با رمز همیشه در دسترس است.</p>')+
 actionBtn('rekey','تغییر رمز برنامه'));
 delayHint();
 $('#lockDelay').onchange=e=>{
   if(!rememberDelay(e.target.value)){
    e.target.value=String(lockMinutes());
    toast('ذخیرهٔ زمان قفل ممکن نشد.');
   }else toast('زمان قفل ذخیره شد.');
   delayHint();
 };
 $('#now').onclick=()=>lockScreen(false);
 $('#rekey').onclick=()=>accessForm('تغییر رمز برنامه',currentPass()+freshPass('رمز جدید · حداقل ۱۰ نویسه'),'ذخیرهٔ رمز',async({pw,old,active,signal})=>{
   await vault.change('password',old,pw,signal);if(active()){securityPage();toast('رمز تغییر کرد.')}
 },'رمز فعلی بررسی نشد.');
 function openEnrollStep(){
   const ctrl=new AbortController();
   modal.addEventListener('close',()=>ctrl.abort(),{once:true});
   show('فعال‌سازی Face ID · گام ۲ از ۲','<div id="enrollStep"><p class="rt hint">رمز تأیید شد. اکنون دکمهٔ زیر را لمس کنید تا پنجرهٔ Face ID یا اثر انگشت باز شود (فقط یک‌بار اسکن لازم است).</p>'+issueBox+'<button type="button" class="primary full mt faceIdBtn" id="enrollFaceId">'+I('faceid',22)+'ثبت Face ID روی این دستگاه</button></div>');
   const btn=$('#enrollFaceId'),issue=$('#accessIssue');
   // Run vault.pairDevice synchronously on tap — ZERO awaits beforehand!
   btn.onclick=()=>{
    if(btn.disabled||studioLocked)return;
    btn.disabled=true;issue.textContent='در انتظار تأیید Face ID…';
    vault.pairDevice(ctrl.signal).then(mode=>{
     if(studioLocked||!modal.open||!btn.isConnected)return;
     securityPage();
     toast(mode==='prf'?'Face ID سخت‌افزاری (PRF) فعال شد.':'Face ID با کلید امن دستگاه فعال شد.');
    }).catch(e=>{
     if(studioLocked||!modal.open||!btn.isConnected)return;
     btn.disabled=false;
     issue.textContent=e?.name==='NotAllowedError'?'ثبت Face ID لغو شد یا در تنظیمات دستگاه غیرفعال است. دوباره امتحان کنید.':(e?.name==='Error'&&e.message?e.message:'ثبت کلید انجام نشد. این مرورگر را بررسی کنید یا از رمز استفاده کنید.');
    });
   };
 }
 if(paired){
   $('#autoLogin').onchange=e=>{try{localStorage.setItem(autoKey,e.target.checked?'1':'0')}catch{e.target.checked=false;toast('ذخیرهٔ تنظیم ممکن نشد.')}};
   $('#removeKey').onclick=()=>accessForm('قطع ورود با Face ID','<p class="rt hint">کلید ورود سریع از این دفتر جدا می‌شود و کلید محلی دستگاه پاک می‌شود.</p>'+currentPass(),'قطع ورود با Face ID',async({old,active,signal})=>{
     await vault.change('remove',old,null,signal);localStorage.removeItem(autoKey);if(active())securityPage();
   },'رمز فعلی بررسی نشد.');
 }else $('#register').onclick=()=>accessForm('فعال‌سازی Face ID · گام ۱ از ۲','<p class="rt hint">ابتدا رمز فعلی برنامه را تأیید کنید تا در مرحلهٔ بعد فقط با یک‌بار اسکن Face ID ثبت شود.</p>'+currentPass(),'ادامه',async({old,active})=>{
   await vault.verify(old);
   if(active())openEnrollStep();
 },'رمز فعلی نادرست است.');
}
function restoreBundle(books,labels){
 accessForm('بازیابی همهٔ دفترها',labels+
  '<p class="rt">برای این دستگاه رمز تعیین کنید. تنظیمات ورود و صندوق پیامک منتقل نمی‌شوند.</p>'+
  freshPass('رمز برنامه روی این دستگاه'),'بازیابی همهٔ دفترها',async({pw,signal,active})=>{
   if(writing||!active()||!vault.empty())throw Error('بازیابی یکجا فقط روی دستگاه خالی مجاز است.');
   writing=true;
   try{await vault.install(pw,books,signal)}finally{writing=false}
   if(studioLocked||document.hidden||!active())return lockScreen(false);
   try{
    localStorage.removeItem(plusResume);localStorage.setItem(preference,'blank');
    localStorage.removeItem(autoKey);localStorage.removeItem(delayKey);
   }catch{return lockScreen(false)}
   launch();
   if(!studioLocked&&vault.current(vault.plusKey(false))!==null)openPlus(false);
   toast('همهٔ دفترها بازیابی شدند.');
  },'بازیابی انجام نشد. حافظهٔ دستگاه را بررسی کنید.');
}
async function recoverDevice(text,pw,active){
 const {books}=await Protection.unlock(pw,text);
 if(!active())return;
 const choices=Object.keys(books).filter(k=>vault.isPlus(k)||['studio.practice.2','studio.sandbox.1'].includes(k));
 vault.checkBundle(books);
 const name=k=>vault.isPlus(k)?plusLabel(k===vault.plusKey(true)):k==='studio.practice.2'?'دفتر شخصی':'دفتر نمونه';
 const labels='<div class="preview">'+choices.map(k=>row(name(k),fa(JSON.parse(books[k]).events.length)+' ثبت')).join('')+'</div>';
 show('بررسی نسخهٔ رمزدار',labels+'<p class="rt">تمام دفترها خوانده و کنترل شدند. هنوز تغییری انجام نشده است.</p>'+
  (vault.empty()?actionBtn('restoreAll','بازیابی یکجا روی دستگاه خالی','primary'):vault.secured()?actionBtn('replaceAllBtn','جایگزینی کامل همهٔ دفترها با این پشتیبان','danger'):'')+
  '<h3 class="mt">بررسی یک دفتر</h3>'+choices.map((k,i)=>actionBtn('recover'+i,name(k))).join('')+issueBox);
 if($('#restoreAll'))$('#restoreAll').onclick=()=>restoreBundle(books,labels);
 if($('#replaceAllBtn'))$('#replaceAllBtn').onclick=()=>accessForm('جایگزینی کامل همهٔ دفترها',labels+
  '<p class="rt hint">تمامی دفترهای فعلی با این پشتیبان جایگزین می‌شوند. ابتدا یک نسخه از وضعیت فعلی ذخیره می‌شود.</p>'+
  currentPass()+'<label class="checkLine"><input required type="checkbox">جایگزینی کامل همهٔ دفترها را تأیید می‌کنم</label>',
  'جایگزینی کامل',async({old,signal,active})=>{
   if(writing||!active())throw Error('ثبت دیگری در جریان است.');
   writing=true;
   try{await vault.replaceAll(old,books,signal)}finally{writing=false}
   if(studioLocked||document.hidden||!active())return lockScreen(false);
   load();render();backupPage();toast('همهٔ دفترها جایگزین شدند.');
  },'رمز فعلی درست نیست یا جایگزینی انجام نشد.');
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
function snapshotForm(marker){
 accessForm('بررسی نسخهٔ خودکار',currentPass(),'بررسی',async({old,active})=>{
  const prev=marker?await device.point(marker):await device.previous();
  if(!prev)throw Error('هنوز نسخهٔ قبلی ذخیره نشده است.');
  await recoverDevice(prev.text,old,active);
 },'رمز درست نیست یا نسخه خوانده نشد.');
}
function backupPage(){
 const snap=(id,r,label)=>r?actionBtn(id,label+' · '+fa(r.events.length)+' ثبت'):'';
 show('پشتیبان و بازیابی','<div class="preview">'+row(bookLabel(),fa(record.events.length)+' ثبت')+
 '</div>'+
 (vault.secured()?'<div id="localCopies" class="rt" role="status">بررسی نسخه‌های روی دستگاه…</div>'+
 actionBtn('makeAll','پشتیبان رمزدار همهٔ دفترها','primary'):'')+
 actionBtn('readFile','بررسی فایل و بازیابی',vault.secured()?'secondary':'primary')+
 actionBtn('makeFile','پشتیبان فقط از دفتر فعلی','secondary')+
 actionBtn('cloudBackup','پشتیبان ابری (GitHub / Firebase)','secondary')+
 '<p class="rt mt">پاک کردن داده‌های مرورگر، نسخه‌های محلی را هم حذف می‌کند. فایل پشتیبان را جدا نگه دارید.</p>'+
 (vault.secured()?'<h3 class="mt">نسخه‌های خودکار روی دستگاه</h3><p class="rt">پیش از آخرین ذخیره و تا سه روز قبلیِ دارای تغییر. برای دیدن اختلاف‌ها یک نسخه را انتخاب کنید.</p>'+actionBtn('previousDevice','پیش از آخرین ذخیره')+'<div id="dailyCopies"></div>'+
 (typeof window.showDirectoryPicker==='function'?'<details><summary>پشتیبان خودکار در پوشه</summary><p class="rt">با اجازهٔ شما، یک فایل رمزدار از همهٔ دفترها اکنون و پس از هر ذخیره در این نشست ساخته می‌شود. بازیابی با رمز برنامه است. فایل‌های قبلی را خودتان مدیریت کنید.</p>'+actionBtn('folder',device.active()?'توقف پشتیبان پوشه':'انتخاب پوشه روی دستگاه')+'<p class="rt" id="folderState">'+esc(device.status())+'</p></details>':'<p class="rt">برای نسخهٔ خارج از مرورگر، فایل همهٔ دفترها را در Files ذخیره کنید.</p>'):'')+
 (record.previous||record.beforeRestore?'<h3 class="mt">بازگشت در همین مرورگر</h3><p class="rt">پیش از بازگشت، اختلاف‌ها را می‌بینید.</p>':'')+
 snap('prior',record.previous,'پیش از آخرین تغییر')+snap('undoRestore',record.beforeRestore,'پیش از آخرین بازیابی'));
 if($('#folder'))$('#folder').onclick=async()=>{
   const state=$('#folderState');
   if(device.active()){device.stop();return backupPage()}
   try{await device.choose();if(state.isConnected)backupPage()}
   catch{state.textContent='پوشه انتخاب نشد یا اجازهٔ نوشتن وجود ندارد.'}
 };
 if($('#previousDevice')){
   $('#previousDevice').onclick=()=>snapshotForm();
   const label=$('#localCopies'),box=$('#dailyCopies');
   device.points().then(({time,days})=>{
    if(!label.isConnected||studioLocked)return;
    label.textContent=time?'آخرین ذخیره روی دستگاه · '+fd(time,{dateStyle:'medium',timeStyle:'short'}):'نسخهٔ محلی ثبت نشده است.';
    box.innerHTML=days.map((d,i)=>actionBtn('daily'+i,fd(d.time,{dateStyle:'medium',timeStyle:'short'}))).join('');
    days.forEach((d,i)=>$('#daily'+i).onclick=()=>snapshotForm(d.marker));
   }).catch(()=>{label.textContent='فهرست نسخه‌های محلی خوانده نشد. یک فایل پشتیبان بسازید.'});
   $('#makeAll').onclick=()=>accessForm('پشتیبان همهٔ دفترها',
    '<p class="rt">با رمز فعلی برنامه باز می‌شود. همهٔ دفترها و سوابق مالی را دارد. توکن، صندوق پیامک و تنظیمات ورود در آن نیستند.</p>'+currentPass(),
    'ساخت و بررسی فایل',async({old,active})=>{
     const text=await vault.exportAll(old);
     if(!active())return;
     releaseFile();
     downloadUrl=URL.createObjectURL(new Blob([text],{type:'application/json'}));
     show('فایل آماده است','<p>بازخوانی همهٔ دفترها با رمز فعلی برنامه تأیید شد. فایل را بیرون از مرورگر ذخیره کنید.</p><a class="primary full mt fileButton" href="'+downloadUrl+'" download="Sarmaye-PLUS-All-'+Date.now()+'.json">ذخیرهٔ فایل همهٔ دفترها</a>');
    },'رمز یا اطلاعات دفترها تأیید نشد.');
 }
 if($('#cloudBackup'))$('#cloudBackup').onclick=()=>Shared.openCloudBackup();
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
