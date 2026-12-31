'use strict';
const gate=$('#gate'),shell=$('.shell'),autoKey='studio.auto.4',pinModeKey='plus.pinMode.1';
const isIOS=()=>/iPhone|iPad|iPod/i.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isPinMode=()=>{try{return localStorage.getItem(pinModeKey)==='1'}catch{return false}};
const rememberPinMode=pw=>{try{if(pw!=null)localStorage.setItem(pinModeKey,Protection.isPin(pw)?'1':'0')}catch{}};
const pwField=(id,title,fresh=false,pinHint=false)=>'<div class="pwField"><label for="'+id+'">'+title+'</label><div class="pwWrap"><input type="password" data-secret="1" dir="ltr" id="'+id+'" required minlength="4" maxlength="256"'+(pinHint?' inputmode="numeric" placeholder="پین عددی یا رمز"':'')+' autocomplete="'+(fresh?'new-password':'current-password')+'"><button type="button" class="pwToggle" data-pw-toggle="'+id+'" aria-label="نمایش یا مخفی کردن رمز" aria-pressed="false">'+I('eye',19)+'</button></div></div>';
const actionBtn=(id,title,css='secondary')=>'<button type="button" class="full mt '+css+'" id="'+id+'">'+title+'</button>';
const issueBox='<p id="accessIssue" class="neg" role="alert"></p>';
const currentPass=()=>pwField('currentPass',isPinMode()?'پین یا رمز فعلی':'رمز فعلی برنامه',false,isPinMode());
const freshPass=title=>{
 const pin=isPinMode();
 return '<div class="secretKindToggle" role="group" aria-label="نوع قفل">'+
  '<button type="button" data-secret-kind="pin" aria-pressed="'+pin+'">پین عددی سریع (۴ تا ۸ رقم)</button>'+
  '<button type="button" data-secret-kind="text" aria-pressed="'+(!pin)+'">رمز متنی دلخواه</button>'+
  '</div>'+pwField('passOne',title,true,pin)+pwField('passTwo','تکرار پین یا رمز',true,pin);
};
document.addEventListener('click',e=>{
 const toggle=e.target.closest?.('[data-pw-toggle]');
 if(toggle){
  const input=document.getElementById(toggle.dataset.pwToggle);
  if(!input)return;
  const show=input.type==='password';
  input.type=show?'text':'password';
  toggle.setAttribute('aria-pressed',String(show));
  toggle.innerHTML=I(show?'hidden':'eye',19);
  return;
 }
 const kindBtn=e.target.closest?.('[data-secret-kind]');
 if(kindBtn){
  const isP=kindBtn.dataset.secretKind==='pin';
  const group=kindBtn.closest('.secretKindToggle');
  group?.querySelectorAll('[data-secret-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b===kindBtn)));
  for(const id of ['passOne','passTwo']){
   const inp=document.getElementById(id);
   if(!inp)continue;
   inp.setAttribute('inputmode',isP?'numeric':'text');
   inp.placeholder=isP?'مثلاً ۴ تا ۸ رقم':'حداقل ۴ نویسه';
  }
  document.getElementById('passOne')?.focus({preventScroll:true});
 }
});
const bookLabel=()=>record?.transfer?plusLabel(record.transfer.sample):blank?'دفتر شخصی':'دفتر نمونه';
// Only the chosen interval persists. The unlock session and its deadline stay in memory.
const delayKey='plus.lockMinutes.1';
const delays={'0':'فوری','1':'بعد از ۱ دقیقه','2':'بعد از ۲ دقیقه','5':'بعد از ۵ دقیقه','15':'بعد از ۱۵ دقیقه','-1':'فقط هنگام بستن برنامه'};
function lockMinutes(){
 try{
  const value=localStorage.getItem(delayKey);
  if(Object.hasOwn(delays,value))return Number(value);
 }catch{}
 return 5;
}
function delayField(initial=lockMinutes()){
 return '<label class="lockDelay">قفل پس از رفتن به برنامهٔ دیگر<select id="lockDelay">'+
  Object.entries(delays).map(([key,title])=>'<option value="'+key+'" '+(Number(key)===initial?'selected':'')+'>'+title+'</option>').join('')+
  '</select></label><p class="rt delayHint" id="delayHint" hidden>تا پایان این زمان، هرکس به گوشیِ باز دسترسی داشته باشد می‌تواند بدون رمز به دفتر برگردد.</p>';
}
function delayHint(){
 const v=$('#lockDelay').value;
 $('#delayHint').hidden=v==='0';
 $('#delayHint').textContent=v==='-1'?'تا وقتی برنامه کاملاً بسته نشود، در جابه‌جایی بین برنامه‌ها قفل نمی‌شود.':'تا پایان این زمان، هرکس به گوشیِ باز دسترسی داشته باشد می‌تواند بدون رمز به دفتر برگردد.';
}
function rememberDelay(value){
 if(!Object.hasOwn(delays,value))return false;
 try{localStorage.setItem(delayKey,value);return true}catch{return false}
}
let away=null,savedPage='home';
function clearAway(){
 if(away?.timer)clearTimeout(away.timer);
 away=null;
}
function expired(state){
 const mins=lockMinutes();
 if(mins<0)return false;
 // Background timers can be suspended. Re-check both clocks before revealing the UI.
 const elapsed=Date.now()-state.wall,active=performance.now()-state.mono;
 return !(elapsed>=0&&active>=0&&Math.max(elapsed,active)<Math.min(state.limit,mins*60000));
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
 if(!studioLocked&&page&&Object.hasOwn(pages,page))savedPage=page;
 clearAway();
 shell.hidden=true;
 leaveMigration(false);
 studioLocked=true;Books252.clear();Sections.clearSearch();MarketBoard.pause();SmsBox.clear();pending?.abort();pending=null;vault?.drop();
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
function launch(checked){
 try{
   if(document.hidden&&vault.secured())return lockScreen(false);
   if(modal.open)modal.close();
   resumePlus();load(checked);studioLocked=false;
   if(savedPage&&Object.hasOwn(pages,savedPage))page=savedPage;
   render();
   gate.replaceChildren();gate.hidden=true;shell.hidden=false;returnAuto=false;
 }catch{failClosed()}
}
function lockScreen(auto=false){
 cover();returnAuto=auto;
 const hasBio=vault.paired(),pinMode=isPinMode();
 const appTitle=(typeof getAppName==='function'&&getAppName())||'سرمایه پلاس';
 const hint=!hasBio&&vault.needsBioUpgrade()?'برای فعال‌سازی دوبارهٔ ورود سریع، با رمز وارد شوید و در تنظیمات امنیت، ورود سریع را دوباره راه‌اندازی کنید.':
   auto?'برای حفظ حریم خصوصی، برنامه قفل شد.':'برای ادامه وارد شوید';
 const label=pinMode?'پین یا رمز برنامه':'رمز برنامه';
 const pass=pwField('loginPass',label,false,pinMode);
 gate.innerHTML='<form class="panel" id="login">'+
  '<img class="brand251" src="./plus-180.png" alt="" width="62" height="62">'+
  '<h1>'+esc(appTitle)+'</h1><p class="rt loginSub">'+hint+'</p>'+
  (hasBio?
   '<button type="button" class="full mt primary faceIdBtn" id="deviceLogin">'+I('faceid',22)+'ورود با Face ID / اثر انگشت</button>'+
   issueBox+'<details id="passFallback" class="loginMore"><summary>ورود با '+label+'</summary>'+
    pass+'<button type="submit" class="full secondary">ورود</button></details>':
   pass+issueBox+'<button type="submit" class="full primary">ورود</button>')+
  '<details class="loginMore" id="help251"><summary>راهنمای ورود و نصب</summary>'+
  '<p>رمزی را وارد کنید که برای همین برنامه انتخاب کرده‌اید. برای تغییر زمان قفل، پس از ورود به «تنظیمات» و سپس «امنیت و حریم خصوصی» بروید.</p>'+
  actionBtn('lockInstall','نصب و کار آفلاین','plain')+'</details></form>';

 $('#lockInstall').onclick=()=>PlusOffline.panel();
 $('#login').onsubmit=e=>{e.preventDefault();const pw=$('#loginPass').value;$('#loginPass').value='';enterApp(pw,false)};
 if($('#deviceLogin'))$('#deviceLogin').onclick=()=>enterApp(null,false);
 if(!document.hidden)attemptAuto();
}
async function openDirect(){
 if(!vault.direct()||document.hidden||pending)return lockScreen(false);
 const requested=device.directId();
 cover();
 const ctrl=pending=new AbortController();
 gate.textContent='در حال بررسی دسترسی این دستگاه…';
 try{
   const checked=await vault.enterDirect(ctrl.signal,preferredJournal());
   if(ctrl!==pending)return;
   pending=null;
   if(document.hidden||!vault.direct())return lockScreen(false);
   launch(checked);
 }catch{
   if(ctrl!==pending)return;
   // Never keep advertising a missing/invalid key or erase a newer tab's grant.
   if(requested===device.directId())await vault.disableDirect().catch(()=>{});
   if(ctrl!==pending)return;
   pending=null;
   lockScreen(false);
   $('#accessIssue').textContent='ورود مستقیم در دسترس نیست. با رمز برنامه وارد شوید. داده‌ها را پاک نکنید.';
   if($('#passFallback'))$('#passFallback').open=true;
 }
}
function preferredJournal(){
 const slot=localStorage.getItem(plusResume);
 return vault.isPlus(slot)?slot:localStorage.getItem(preference)==='sample'?'studio.sandbox.1':'studio.practice.2';
}
function attemptAuto(){
 if(!studioLocked||pending||!returnAuto||document.hidden||isIOS())return;
 returnAuto=false;
 let enabled=false;
 try{enabled=localStorage.getItem(autoKey)==='1'}catch{return}
 if(enabled&&vault.paired())return enterApp(null,true);
}
const failKey='plus.loginFails.1';
function readFails(){try{const x=JSON.parse(localStorage.getItem(failKey)||'{}');return {count:Number(x.count)||0,until:Number(x.until)||0}}catch{return {count:0,until:0}}}
function writeFails(v){try{if(v.count<=0)localStorage.removeItem(failKey);else localStorage.setItem(failKey,JSON.stringify(v))}catch{}}
function failedPassword(){
 const count=readFails().count+1;
 const secs=count>=8?120:count>=7?60:count>=6?30:count>=5?10:0;
 writeFails({count,until:secs?Date.now()+secs*1000:0});
 return secs?'رمز نادرست است. برای امنیت، '+fa(secs)+' ثانیه صبر کنید.':'رمز نادرست است یا دفتر خوانده نشد.';
}
// Keep everything before vault.enter() 100% synchronous so iOS preserves Face ID user activation!
async function enterApp(pw,fromAuto=false){
 if(pw===null&&pending)return;
 if(pw!==null){
  const f=readFails(),wait=Math.ceil((f.until-Date.now())/1000);
  if(wait>0){$('#accessIssue').textContent='تلاش‌های ناموفق زیاد بوده است. '+fa(wait)+' ثانیه صبر کنید.';return}
 }
 pending?.abort();const ctrl=pending=new AbortController();
 returnAuto=false;
 if($('#deviceLogin'))$('#deviceLogin').disabled=true;
 $('#accessIssue').textContent=pw===null?'در انتظار تأیید Face ID…':'در حال بررسی…';
 try{
   const checked=await vault.enter(pw,ctrl.signal,preferredJournal());
   if(pending!==ctrl)return;
   pending=null;
   writeFails({count:0,until:0});
   if(pw!==null)rememberPinMode(pw);
   if(document.hidden)return lockScreen(false);
   launch(checked);


 }catch(err){
   if(pending!==ctrl)return;
   pending=null;
   if(['UNSUPPORTED_JOURNAL','OFFLINE_MIGRATION','UPGRADE_STORAGE'].includes(err?.code)){
      $('#accessIssue').textContent=err.message;
      if(err.code==='OFFLINE_MIGRATION')$('#help251').open=true;
   }else if(pw===null){
      if($('#passFallback'))$('#passFallback').open=true;
      if(fromAuto&&err?.name==='NotAllowedError'){
        $('#accessIssue').textContent='برای ورود سریع، دکمهٔ «ورود با Face ID» را لمس کنید.';
      }else{
        $('#accessIssue').textContent=err?.name==='Error'&&err.message?err.message:'تأیید Face ID انجام نشد. دوباره تلاش کنید یا با رمز وارد شوید.';
      }
   }else{
      $('#accessIssue').textContent=failedPassword();
   }
   if($('#deviceLogin'))$('#deviceLogin').disabled=false;
 }
}
function background(leaving=false){
 SmsBox.forgetUndo();
 for(const button of modal.querySelectorAll('.smsOriginal [aria-expanded="true"]'))button.click();
 document.documentElement.classList.add('plusAway');
 for(const field of document.querySelectorAll('input[type=password],input[data-secret]')){field.value='';field.type='password'}
 if(migrationSession)leaveMigration(true);
 if(!vault?.secured()){
   if($('#accessForm')&&!$('#fileInput')){modal.close();modal.replaceChildren();releaseFile()}
   if(downloadUrl){modal.close();modal.replaceChildren();releaseFile()}
   return;
 }
 if(studioLocked){
   if(leaving&&pending){
    lockScreen(false);
   }
   if($('#lockDelay')){$('#lockDelay').value=String(lockMinutes());delayHint()}
   return;
 }
 const mins=lockMinutes();
 if(leaving)return lockScreen(!vault.direct());
 if(vault.direct()){
   // In direct mode a timeout would give false protection after a reload.
   // Clear sensitive dialogs, but do not interrupt a pending file selection.
   if(modal.open&&!$('#fileInput')&&!$('#enrollStep')){modal.close();modal.replaceChildren();releaseFile()}
   return;
 }
 if(mins<0){away={wall:Date.now(),mono:performance.now(),limit:Infinity};return}
 const limit=mins*60000;
 if(!limit||away&&expired(away))return lockScreen(true);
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
window.addEventListener('pageshow',e=>{
 if(e.persisted&&studioLocked&&vault?.direct()&&!document.hidden)openDirect();
 foreground();
});
window.addEventListener('storage',e=>{
 if(device&&e.key===device.directMarker){
   if(vault?.secured())lockScreen(false);
   return;
 }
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
 const ownerRequired=!!f.querySelector('#currentPass')&&!f.querySelector('#fileInput')&&vault.secured();
 modal.addEventListener('close',()=>ctrl.abort(),{once:true});
 f.onsubmit=async e=>{
   e.preventDefault();
   if(send.disabled||studioLocked)return;
   const pw=$('#passOne')?.value,old=$('#currentPass')?.value;
   if(pw!==undefined&&(pw.trim().length<4||pw!==$('#passTwo').value)){
     issue.textContent='پین یا رمز باید حداقل ۴ رقم/نویسه باشد و با تکرار آن یکسان باشد.';return;
   }
   send.disabled=true;issue.textContent='در حال بررسی…';
   const active=()=>!studioLocked&&modal.open&&f.isConnected&&!ctrl.signal.aborted;
   try{
     // The local device key does not prove the user is the owner.
     // Apply the login retry delay to step-up prompts, never to imported files.
     if(ownerRequired){
       const wait=Math.ceil((readFails().until-Date.now())/1000);
       if(wait>0)throw Error('تلاش‌های ناموفق زیاد بوده است. '+fa(wait)+' ثانیه صبر کنید.');
       try{await vault.verify(old)}
       catch(e){
         if(e.name==='OperationError'||e.message==='رمز فعلی نادرست است.')throw Error(failedPassword());
         throw e;
       }
       if(!active()||document.hidden)return;
       writeFails({count:0,until:0});
     }
     await callback({pw,old,active,signal:ctrl.signal});
   }
   catch(e){if(active())issue.textContent=e.name==='Error'&&e.message?e.message:error}
   finally{send.disabled=false}
 };
}
function openEnrollStep(upgrade=false){
   const ctrl=new AbortController();
   modal.addEventListener('close',()=>ctrl.abort(),{once:true});
   const heading=upgrade?'به‌روزرسانی Face ID آیفون':'فعال‌سازی Face ID';
   const note=upgrade?'برای رفع قطعی مشکل از کار افتادن Face ID در دفعات بعد روی آیفون، یک‌بار دکمهٔ زیر را لمس کنید تا کلید جدید مقاوم ثبت شود.':'اکنون دکمهٔ زیر را لمس کنید تا پنجرهٔ Face ID یا اثر انگشت باز شود (فقط یک‌بار اسکن لازم است).';
   show(heading,'<div id="enrollStep"><p class="rt hint">'+note+'</p>'+issueBox+'<button type="button" class="primary full mt faceIdBtn" id="enrollFaceId">'+I('faceid',22)+(upgrade?'به‌روزرسانی یک‌لمسی Face ID':'ثبت Face ID روی این دستگاه')+'</button>'+(upgrade?actionBtn('skipBioUpgrade','فعلاً رد کردن','plain'):'')+'</div>');
   const btn=$('#enrollFaceId'),issue=$('#accessIssue');
   if($('#skipBioUpgrade'))$('#skipBioUpgrade').onclick=()=>modal.close();
   // Run vault.pairDevice synchronously on tap — ZERO awaits beforehand!
   btn.onclick=()=>{
    if(btn.disabled||studioLocked)return;
    btn.disabled=true;issue.textContent='در انتظار تأیید Face ID…';
    vault.pairDevice(ctrl.signal).then(mode=>{
     if(studioLocked||!modal.open||!btn.isConnected)return;
     securityPage();
     toast('ورود سریع با PRF فعال شد.');
    }).catch(e=>{
     if(studioLocked||!modal.open||!btn.isConnected)return;
     btn.disabled=false;
     issue.textContent=e?.name==='NotAllowedError'?'ثبت Face ID لغو شد یا در تنظیمات دستگاه غیرفعال است. دوباره امتحان کنید.':(e?.name==='Error'&&e.message?e.message:'ثبت کلید انجام نشد. این مرورگر را بررسی کنید یا از پین/رمز استفاده کنید.');
    });
   };
}
// No reusable authorization flag: each restricted operation gets one check.
function ownerAction(title,run){
 if(!vault.secured())return run();
 accessForm(title,currentPass(),'تأیید و ادامه',async({active})=>{
   if(active()&&!document.hidden)return run();
 },'رمز برنامه بررسی نشد.');
}
function directSettings(enable){
 const warning=enable?
  '<p class="rt">هرکس به گوشی باز دسترسی داشته باشد می‌تواند همهٔ دفترها را ببیند و ثبت کند. این مرورگر کلید باز کردن دفتر را نگه می‌دارد. قفل زمان‌دار و درخواست Face ID هنگام ورود تا خاموش کردن این حالت اجرا نمی‌شوند.</p>'+
  '<p class="rt hint">رمز برنامه را نگه دارید. با حذف کلید یا انتقال به دستگاه دیگر، ورود مستقیم در دسترس نیست. پیش از ادامه یک پشتیبان رمزدار و قابل بازیابی داشته باشید.</p>'+
  '<label class="checkLine"><input required id="directConsent" type="checkbox">ورود بدون احراز هویت را فقط برای همین مرورگر می‌پذیرم.</label>':
  '<p class="rt">کلید ورود مستقیم از این مرورگر حذف می‌شود. پس از بستن، رمز برنامه یا ورود زیست‌سنجی ثبت‌شده لازم خواهد بود.</p>';
 accessForm(enable?'فعال‌سازی ورود مستقیم':'بازگشت به ورود امن',warning+currentPass(),
  enable?'فعال کردن ورود مستقیم':'خاموش کردن ورود مستقیم',async({old,active,signal})=>{
   if(enable)await vault.enableDirect(old,signal);
   else await vault.disableDirect(old,signal);
   if(active()){securityPage();toast(enable?'ورود مستقیم فعال شد.':'ورود مستقیم خاموش شد.')}
  },'تغییر روش ورود کامل نشد. وضعیت را بررسی کنید.');
}
function securityPage(){
 if(!vault.secured()){
   accessForm('قفل مشترک','<p class="rt hint">دفترهای این مرورگر با یک رمز مشترک محافظت می‌شوند. با بستن کامل برنامه، دفترها قفل می‌شوند. پین یا رمز فراموش‌شده قابل بازیابی نیست. ابتدا یک فایل پشتیبان بگیرید.</p>'+
   freshPass('پین عددی یا رمز برنامه')+delayField(localStorage.getItem(delayKey)===null?5:lockMinutes()),'فعال‌سازی قفل',async({pw,active,signal})=>{
     const delay=$('#lockDelay').value;
     await vault.enable(pw,key,raw,record,signal);
     rememberPinMode(pw);
     rememberDelay(delay);
     if(document.hidden)return lockScreen(false);
     if(!studioLocked){localStorage.setItem(preference,blank?'blank':'sample');load();render();if(active())modal.close();toast('قفل مشترک دفترها فعال شد.')}
   },'فعال‌سازی انجام نشد.');
   delayHint();$('#lockDelay').onchange=delayHint;return;
 }
 const paired=vault.paired(),direct=vault.direct();
 const modeLabel=paired?(direct?'ثبت شده، غیرفعال در ورود مستقیم':'فعال (PRF)'):'تنظیم نشده';
 const entry=direct?
  '<p class="rt hint">دفترها بدون رمز باز می‌شوند. قفل دستی ورود مستقیم را خاموش می‌کند.</p>'+
  actionBtn('disableDirect','خاموش کردن ورود مستقیم'):
  delayField()+'<p class="rt">بعد از بستن کامل برنامه یا بارگذاری مجدد، تأیید هویت لازم است.</p>';
 show('قفل و ورود سریع','<div class="preview">'+row('ورود به دفترها',direct?'مستقیم روی این دستگاه':'با تأیید هویت')+row('Face ID / اثر انگشت',modeLabel)+'</div>'+
 actionBtn('now',direct?'قفل و خاموش کردن ورود مستقیم':'قفل همین حالا','primary')+entry+
 (direct?'':paired?
  (isIOS()?'<p class="rt mt">در آیفون، باز کردن قفل با یک لمس سریع روی دکمهٔ Face ID انجام می‌شود.</p>':'<label class="checkLine mt"><input type="checkbox" id="autoLogin" '+(localStorage.getItem(autoKey)==='1'?'checked':'')+'>درخواست خودکار هنگام باز کردن</label>')+
  actionBtn('repairBio','بازسازی کلید Face ID','secondary')+
  actionBtn('removeKey','قطع ورود با Face ID','danger'):
  actionBtn('register','فعال‌سازی ورود با Face ID یا اثر انگشت')+'<details><summary>سازگاری ورود سریع</summary><p class="rt">ورود با چهره یا اثر انگشت به پشتیبانی دستگاه و مرورگر از WebAuthn PRF نیاز دارد. پین یا رمز برنامه را نگه دارید.</p></details>')+
 actionBtn('rekey','تغییر پین یا رمز برنامه')+
 (direct?'':'<details class="advanced245"><summary>پیشرفته · ورود بدون تأیید هویت</summary><p class="rt">ورود مستقیم، قفل زمان‌دار و درخواست تشخیص چهره را غیرفعال می‌کند.</p>'+actionBtn('enableDirect','تنظیم ورود مستقیم بدون رمز')+'</details>'));
 if(direct)$('#disableDirect').onclick=()=>directSettings(false);
 else{
 $('#enableDirect').onclick=()=>directSettings(true);
 delayHint();
 $('#lockDelay').onchange=e=>{
   const value=e.target.value;
   if(Number(value)===lockMinutes())return;
   ownerAction('تغییر زمان قفل به «'+delays[value]+'»',()=>{
     const saved=rememberDelay(value);
     securityPage();toast(saved?'زمان قفل ذخیره شد.':'ذخیرهٔ زمان قفل ممکن نشد.');
   });
 };
 }
 $('#now').onclick=()=>{
   const stop=direct?vault.disableDirect():null;
   lockScreen(false);
   stop?.catch(()=>{if(studioLocked&&$('#accessIssue'))$('#accessIssue').textContent='حذف کلید کامل نشد. پس از ورود وضعیت ورود مستقیم را بررسی کنید.'});
 };
 $('#rekey').onclick=()=>accessForm('تغییر پین یا رمز برنامه',currentPass()+freshPass('پین یا رمز جدید'),'ذخیرهٔ رمز',async({pw,old,active,signal})=>{
   await vault.change('password',old,pw,signal);rememberPinMode(pw);if(active()){securityPage();toast('پین یا رمز تغییر کرد.')}
 },'رمز فعلی بررسی نشد.');
 if(direct)return;
 if(paired){
   if($('#autoLogin'))$('#autoLogin').onchange=e=>{
     const value=e.target.checked;
     ownerAction('تغییر درخواست خودکار ورود',()=>{
       try{localStorage.setItem(autoKey,value?'1':'0')}catch{toast('ذخیرهٔ تنظیم ممکن نشد.')}
       securityPage();
     });
   };
   $('#repairBio').onclick=()=>ownerAction('تأیید بازسازی کلید ورود',()=>openEnrollStep(vault.needsBioUpgrade?.()||false));
   $('#removeKey').onclick=()=>accessForm('قطع ورود با Face ID','<p class="rt hint">کلید ورود سریع از این دفتر جدا می‌شود و کلید محلی دستگاه پاک می‌شود.</p>'+currentPass(),'قطع ورود با Face ID',async({old,active,signal})=>{
     await vault.change('remove',old,null,signal);localStorage.removeItem(autoKey);if(active())securityPage();
   },'رمز فعلی بررسی نشد.');
 }else $('#register').onclick=()=>accessForm('فعال‌سازی Face ID · گام ۱ از ۲','<p class="rt hint">ابتدا پین یا رمز فعلی برنامه را تأیید کنید تا در مرحلهٔ بعد فقط با یک‌بار اسکن Face ID ثبت شود.</p>'+currentPass(),'ادامه',async({active})=>{
   if(active())openEnrollStep(false);
 },'رمز فعلی نادرست است.');
}
function duplicate252(events,other){
 if(!events.length||!vault.secured())return false;
 const raw=vault.current(other);
 if(!raw||!compareEvents(JSON.parse(raw).events,events).identical)return false;
 show('اطلاعات تکراری','<p>همین ثبت‌ها در «'+esc(Settings245.label(other))+'» وجود دارند. دفتر دیگری ساخته نشد.</p>'+link('books251','مدیریت دفترها','primary full'));
 return true;
}
function restoreChoice252(books){
 const available=['studio.practice.2',vault.plusKey(false)].filter(k=>books[k]&&JSON.parse(books[k]).events.length);
 if(available.length<2)return {html:'',read:()=>available[0]||'studio.practice.2'};
 const html='<fieldset class="pick252"><legend>کدام دفتر اصلی باشد؟</legend><p>هر دو دفتر جداگانه بازیابی می‌شوند. بعداً می‌توانید انتخابتان را تغییر دهید.</p>'+
  available.map((k,i)=>{
   const events=JSON.parse(books[k]).events,at=events.reduce((a,e)=>Math.max(a,e.at),0);
   return '<label><input type="radio" name="main252" required value="'+i+'"><span>'+(i?'دفتر بازیابی‌شده':'دفتر شخصی')+'<small>'+fa(events.length)+' ثبت · آخرین ثبت '+fd(at,{dateStyle:'short'})+'</small></span></label>';
  }).join('')+'</fieldset>';
 return {html,read:()=>{
  const selected=$('#accessForm [name=main252]:checked');
  if(!selected||!available[selected.value])throw Error('دفتر اصلی را انتخاب کنید.');
  return available[selected.value];
 }};
}
function restored252(slot){
 Books252.restored(slot);
 if(studioLocked)return;
 const name=Books252.state().visible.length>1?esc(Settings245.label()):'دفتر اصلی';
 $('#view').insertAdjacentHTML('afterbegin','<section class="panel restoreSummary"><h2 role="status">اطلاعات شما بازیابی شد</h2>'+
   row(name,hidden?'••••':fa(record.events.length)+' ثبت')+
   (record.events.length&&!hidden?row('آخرین ثبت',fd(Books252.info(key).at,{dateStyle:'short'})):'')+
   link('dismiss252','ادامه در خانه','primary full mt')+'</section>');
}
function installPracticeBackup(d){
 const target=vault.validate(d.events,true);
 accessForm('بازیابی و رمزگذاری دفتر شخصی',
  '<div class="preview">'+row('دفتر شخصی',fa(d.events.length)+' ثبت')+row(target.summary.unknown?'خالص با بدهی‌های مشخص':'خالص دارایی',money(target.summary.net)+' تومان')+'</div>'+
  '<p class="rt hint">برای محافظت از این دفتر روی این دستگاه، یک پین عددی (۴ تا ۸ رقم) یا رمز دلخواه تعیین کنید. رمز فراموش‌شده قابل بازیابی نیست.</p>'+
  freshPass('پین یا رمز برنامه روی این دستگاه'),
  'بازیابی و رمزگذاری',async({pw,signal,active})=>{
   if(writing||!active()||vault.secured())throw Error('وضعیت دفتر تغییر کرده است.');
   writing=true;
   try{await vault.enable(pw,'studio.practice.2',null,{events:d.events},signal);rememberPinMode(pw)}finally{writing=false}
   if(studioLocked||document.hidden||!active())return lockScreen(false);
   localStorage.removeItem(plusResume);localStorage.setItem(preference,'blank');
   restored252('studio.practice.2');
   if(active())modal.close();toast('دفتر شخصی بازیابی و رمزگذاری شد.');
  },'بازیابی انجام نشد. حافظهٔ دستگاه را بررسی کنید.');
}
function restoreBundle(books,labels,onInstalled){
 const drafts=vault.drafts(),choice=restoreChoice252(books);
 const confirm=drafts.some(value=>value!==null)?
  '<label class="checkLine"><input id="confirmDrafts" required type="checkbox">پیش‌نویس‌های بدون قفل روی این دستگاه با همهٔ دفترهای پشتیبان جایگزین شوند. اگر لازم‌اند ابتدا از آن‌ها پشتیبان بگیرید.</label>':'';
 accessForm('بازیابی همهٔ دفترها',labels+choice.html+confirm+
  '<p class="rt">برای این دستگاه رمز تعیین کنید. تنظیمات ورود و صندوق پیامک منتقل نمی‌شوند.</p>'+
  freshPass('رمز برنامه روی این دستگاه'),'بازیابی همهٔ دفترها',async({pw,signal,active})=>{
   if(writing||!active()||vault.secured())throw Error('بازیابی یکجا فقط پیش از فعال‌سازی رمز مجاز است.');
   const selected=choice.read();
   writing=true;
   try{
    await vault.install(pw,books,signal,drafts);
    onInstalled?.();
    rememberPinMode(pw);
   }finally{writing=false}
   if(studioLocked||document.hidden||!active())return lockScreen(false);
   try{
    localStorage.removeItem(plusResume);localStorage.setItem(preference,'blank');
    localStorage.removeItem(autoKey);localStorage.removeItem(delayKey);
   }catch{return lockScreen(false)}
   launch();
   restored252(selected);
  },'بازیابی انجام نشد. حافظهٔ دستگاه را بررسی کنید.');
}
async function recoverDevice(text,pw,active,onInstalled){
 const {books}=await Protection.unlock(pw,text);
 if(!active())return;
 const choices=Object.keys(books).filter(k=>vault.isPlus(k)||['studio.practice.2','studio.sandbox.1'].includes(k));
 vault.checkBundle(books);
 const name=k=>k===vault.plusKey(false)?'دفتر بازیابی‌شده':vault.isPlus(k)?plusLabel(true):k==='studio.practice.2'?'دفتر شخصی':'دفتر نمونه';
 const real=choices.filter(k=>k==='studio.practice.2'||k===vault.plusKey(false));
 const showSlots=real.filter(k=>JSON.parse(books[k]).events.length);
 const others=choices.filter(k=>!showSlots.includes(k));
 const rows=list=>list.map(k=>row(name(k),fa(JSON.parse(books[k]).events.length)+' ثبت')).join('');
 const labels='<div class="preview">'+rows(showSlots)+(others.length?'<details class="fold252"><summary>دفترهای نمونه و خالی · '+fa(others.length)+'</summary>'+rows(others)+'</details>':'')+'</div>';
 const same=vault.secured()&&choices.every(k=>books[k]===vault.current(k))&&[vault.plusKey(false),vault.plusKey(true)].every(k=>books[k]!==undefined||vault.current(k)==null);
 const choice=restoreChoice252(books);
 show('بررسی نسخهٔ رمزدار',labels+(same?'<p role="status">همین نسخه روی دستگاه موجود است. نیازی به بازیابی دوباره نیست.</p>':'<p class="rt">همهٔ دفترها بررسی شدند. هنوز تغییری انجام نشده است.</p>')+
  (same?link('books251','مدیریت دفترها','primary full'):!vault.secured()?actionBtn('restoreAll','بازیابی یکجا روی این دستگاه','primary'):actionBtn('replaceAllBtn','جایگزینی کامل همهٔ دفترها با این پشتیبان','danger'))+
  '<details class="fold252"><summary>بررسی یک دفتر</summary>'+choices.map((k,i)=>actionBtn('recover'+i,name(k))).join('')+'</details>'+issueBox);
 if($('#restoreAll'))$('#restoreAll').onclick=()=>restoreBundle(books,labels,onInstalled);
 if($('#replaceAllBtn'))$('#replaceAllBtn').onclick=()=>accessForm('جایگزینی کامل همهٔ دفترها',labels+choice.html+
  '<p class="rt hint">دفترهایی که در فایل نیستند، از نسخهٔ فعال حذف خواهند شد. پیش از جایگزینی از اطلاعات فعلی پشتیبان بگیرید.</p>'+
  '<p class="rt hint">فایل پشتیبان با موفقیت باز شد. برای تأیید جایگزینی تمامی دفترهای فعلی با این فایل، <b>رمز فعلی برنامه در همین دستگاه</b> را وارد کنید.</p>'+
  pwField('currentPass','رمز فعلی برنامه در همین دستگاه')+'<label class="checkLine"><input required type="checkbox">جایگزینی کامل همهٔ دفترها را تأیید می‌کنم</label>',
  'جایگزینی کامل',async({old,signal,active})=>{
   if(writing||!active())throw Error('ثبت دیگری در جریان است.');
   const selected=choice.read();
   writing=true;
   try{await vault.replaceAll(old,books,signal);onInstalled?.()}finally{writing=false}
   if(studioLocked||document.hidden||!active())return lockScreen(false);
   restored252(selected);
  },'رمز فعلی این دستگاه درست نیست یا جایگزینی انجام نشد.');
 choices.forEach((k,i)=>$('#recover'+i).onclick=()=>{
   try{
    const r=vault.parse(books[k],k);
    if(vault.isPlus(k))return restorePlus({events:r.events,transfer:r.transfer,savedAt:r.events.at(-1)?.at||Date.now()});
    if(k==='studio.practice.2'&&!vault.secured())return installPracticeBackup({events:r.events,savedAt:r.events.at(-1)?.at||Date.now()});
    reviewRestore(r.events,r.events.at(-1)?.at||Date.now(),'نسخهٔ دستگاه',k);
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
 show('پشتیبان و بازیابی','<div class="preview backup245"><b>'+esc(Settings245.label(key,true))+' · '+fa(record.events.length)+' ثبت</b>'+
 (vault.secured()?'<div id="localCopies" class="rt" role="status">بررسی ذخیرهٔ دستگاه…</div>':'')+
 '<small>وجود فایل خارج از مرورگر تأیید نشده است.</small></div>'+
 '<h3 class="mt">تهیهٔ فایل رمزدار</h3><p class="rt">تنظیم ورود و صندوق پیامک منتقل نمی‌شود. فایل را جدا از مرورگر نگه دارید و بازخوانی کنید.</p>'+
 (vault.secured()?actionBtn('makeAll','همهٔ دفترهای ذخیره‌شده','primary'):'')+
 actionBtn('makeFile','فقط دفتر فعلی · '+esc(Settings245.label()),'secondary')+
 '<h3 class="mt">بررسی و بازیابی</h3>'+actionBtn('readFile','بررسی فایل و بازیابی',vault.secured()?'secondary':'primary')+
 '<h3 class="mt">فضای ابری</h3>'+actionBtn('cloudBackup','پشتیبان ابری · ارسال دستی','secondary')+
 '<p class="rt mt">پاک کردن داده‌های مرورگر، نسخه‌های محلی را هم حذف می‌کند.</p>'+
 (vault.secured()?'<h3 class="mt">نسخه‌های خودکار روی دستگاه</h3><p class="rt">پیش از آخرین ذخیره و تا سه روز قبلیِ دارای تغییر. برای دیدن اختلاف‌ها یک نسخه را انتخاب کنید.</p>'+actionBtn('previousDevice','پیش از آخرین ذخیره')+'<div id="dailyCopies"></div>'+
 (typeof window.showDirectoryPicker==='function'?'<details><summary>پشتیبان خودکار در پوشه</summary><p class="rt">با اجازهٔ شما، یک فایل رمزدار از همهٔ دفترها اکنون و پس از هر ذخیره در این نشست ساخته می‌شود. بازیابی با رمز برنامه است. فایل‌های قبلی را خودتان مدیریت کنید.</p>'+actionBtn('folder',device.active()?'توقف پشتیبان پوشه':'انتخاب پوشه روی دستگاه')+'<p class="rt" id="folderState">'+esc(device.status())+'</p></details>':'<p class="rt">برای نسخهٔ خارج از مرورگر، فایل همهٔ دفترها را در Files ذخیره کنید.</p>'):'')+
 (record.previous||record.beforeRestore?'<h3 class="mt">بازگشت در همین مرورگر</h3><p class="rt">پیش از بازگشت، اختلاف‌ها را می‌بینید.</p>':'')+
 snap('prior',record.previous,'پیش از آخرین تغییر')+snap('undoRestore',record.beforeRestore,'پیش از آخرین بازیابی'));
 if($('#folder'))$('#folder').onclick=async()=>{
   if(device.active()){device.stop();return backupPage()}
   accessForm('تأیید پشتیبان پوشه',currentPass()+'<p>رمز متنی برنامه باید حداقل ۱۲ نویسه داشته باشد.</p>','بررسی رمز',async({old,active})=>{
    const choose=await vault.authorizeFolder(old);
    if(!active())return;
    show('پشتیبان خودکار',actionBtn('chooseVerifiedFolder','انتخاب پوشه','primary')+issueBox);
    const button=$('#chooseVerifiedFolder');
    button.onclick=async()=>{
     button.disabled=true;
     try{await choose();if(button.isConnected)backupPage()}
     catch{
      if(button.isConnected){
       $('#accessIssue').textContent=device.status()||'پوشه انتخاب نشد یا دفتر تغییر کرد. دوباره تلاش کنید.';
       button.disabled=false;
      }
     }
    };
   },'رمز فعلی بررسی نشد.');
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
   $('#makeAll').onclick=()=>{
    accessForm('پشتیبان همهٔ دفترها',
    '<p class="preview scope245">'+Settings245.scope(true)+'</p><p class="rt">رمز فعلی برنامه را برای تأیید وارد کنید. فایل شامل همهٔ دفترها و سوابق مالی است. کلید ورود، صندوق پیامک و توکن‌ها منتقل نمی‌شوند.</p>'+currentPass()+
    '<label class="checkLine"><input type="checkbox" id="separateBackup" '+(isPinMode()?'checked':'')+'>رمز جداگانه برای فایل</label>'+
    '<div id="backupSecret"></div><p class="rt hint">رمز فایل حداقل ۱۲ نویسه شامل حرف و ۴ نویسهٔ متفاوت باشد. آن را جدا نگه دارید. در صورت فراموشی، فایل قابل بازیابی نیست.</p>',
    'ساخت و بررسی فایل',async({old,pw,active})=>{
     const text=await vault.exportAll(old,pw);
     if(!active())return;
     releaseFile();
     downloadUrl=URL.createObjectURL(new Blob([text],{type:'application/json'}));
     show('فایل آماده است','<p>بازخوانی همهٔ دفترها با '+(pw===undefined?'رمز فعلی برنامه':'رمز جداگانهٔ فایل')+' تأیید شد. فایل را بیرون از مرورگر ذخیره کنید.</p><a class="primary full mt fileButton" href="'+downloadUrl+'" download="Sarmaye-PLUS-All-'+Date.now()+'.json">ذخیرهٔ فایل همهٔ دفترها</a>');
    },'رمز یا اطلاعات دفترها تأیید نشد.');
    const option=$('#separateBackup');
    option.onchange=()=>{
     $('#backupSecret').innerHTML=option.checked?
      pwField('passOne','رمز فایل',true)+pwField('passTwo','تکرار رمز فایل',true):
      '<p class="rt">این فایل با رمز فعلی برنامه باز می‌شود.</p>';
    };
    option.onchange();
   };
 }
 if($('#cloudBackup'))$('#cloudBackup').onclick=()=>ownerAction('تأیید دسترسی به پشتیبان ابری',()=>Shared.openCloudBackup());
 if($('#prior'))$('#prior').onclick=()=>reviewRestore(record.previous.events,record.previous.at,'نسخهٔ قبلی');
 if($('#undoRestore'))$('#undoRestore').onclick=()=>reviewRestore(record.beforeRestore.events,record.beforeRestore.at,'قبل از بازیابی');
 $('#makeFile').onclick=()=>accessForm('ساخت پشتیبان رمزدار',(vault.secured()?currentPass():'')+'<p class="preview scope245">'+Settings245.scope(false)+'</p><p class="rt hint">رمز فایل را جداگانه نگه دارید. بدون آن بازیابی ممکن نیست.</p>'+pwField('passOne','رمز متنی فایل، دست‌کم ۱۲ نویسه شامل حرف',true)+pwField('passTwo','تکرار رمز فایل',true),'ساخت فایل',async({pw,active})=>{
   if(!active())return;
   const text=await Protection.exportFile(pw,record.events,blank,record.transfer);
   if(text.length>64*1024*1024)throw Error('حجم فایل بیشتر از حد قابل بازیابی است.');
   if(!active())return;
   releaseFile();
   downloadUrl=URL.createObjectURL(new Blob([text],{type:'application/json'}));
   show('فایل آماده است','<p class="rt">رمزگشایی آزمایشی فایل موفق بود. برای نگهداری، فایل را ذخیره کنید.</p><a class="primary full mt fileButton" href="'+downloadUrl+'" download="'+(record.transfer?'Sarmaye-PLUS-'+(record.transfer.sample?'example':'import'):'studio-'+(blank?'practice':'sample'))+'-'+Date.now()+'.json">ذخیرهٔ فایل '+esc(Settings245.label())+'</a>');
 },'فایل ساخته نشد.');
 $('#readFile').onclick=()=>{
  accessForm('بررسی و بازیابی فایل پشتیبان',
   '<p class="rt hint">هر نوع فایل پشتیبان کامل <b>سرمایه پلاس</b>، <b>پشتیبان تک‌دفتر</b> یا <b>خروجی کامل سرمایه، املاک و صرافی (بدون‌رمز یا رمزدار)</b> را انتخاب کنید.</p>'+
   '<label>فایل پشتیبان (.json)<input id="fileInput" type="file" accept=".json,application/json" required></label>'+
   '<div id="detectedBackupInfo" class="rt"></div>'+
   '<div id="filePassWrap" class="pwField"><label for="currentPass">رمز فایل (اگر رمزدار است)</label><div class="pwWrap"><input type="password" data-secret="1" dir="ltr" id="currentPass" maxlength="256" autocomplete="current-password" placeholder="برای فایل‌های بدون رمز خالی بگذارید"><button type="button" class="pwToggle" data-pw-toggle="currentPass" aria-label="نمایش یا مخفی کردن رمز" aria-pressed="false">'+I('eye',19)+'</button></div></div>',
   'بررسی و ادامه',async({old,active})=>{
    const file=$('#fileInput').files[0];
    if(!file||file.size>64*1024*1024)throw Error('فایل باید حداکثر ۶۴ مگابایت باشد.');
    let text,parsed;
    try{
     text=await file.text();
     parsed=JSON.parse(text);
    }catch{throw Error('فایل JSON معتبر نیست.')}
    if(parsed?.Meta&&parsed?.Summary)throw Error('این فایل خروجی تحلیلی Sarmaye AI است، نه فایل پشتیبان دفتر.');
    if(Protection.isJournal(parsed?.format)){
     if(!old||old.trim().length<4)throw Error('پین یا رمز فایل پشتیبان کامل (حداقل ۴ رقم/نویسه) را وارد کنید.');
     try{return await recoverDevice(text,old,active)}
     catch(e){throw Error(e?.message&&e.name==='Error'?e.message:'رمز درست نیست یا فایل معتبر نیست. دفتر تغییری نکرد.')}
    }
    if(Protection.isBackup(parsed?.format)){
     if(!old||old.trim().length<4)throw Error('پین یا رمز فایل پشتیبان (حداقل ۴ رقم/نویسه) را وارد کنید.');
     let d;
     try{d=await Protection.importFile(old,text)}
     catch{throw Error('رمز درست نیست یا فایل معتبر نیست. دفتر تغییری نکرد.')}
     if(!active())return;
     if(d.kind==='plus')return restorePlus(d);
     if(d.kind==='practice'&&!vault.secured())return installPracticeBackup(d);
     return reviewRestore(d.events,d.savedAt,'فایل پشتیبان',d.kind==='practice'?'studio.practice.2':'studio.sandbox.1');
    }
    // Universal fallback: detect legacy Sarmaye-APP, Amlak-APP, or Sarafi-APP full backups
    let info;
    try{info=Intake.identify(parsed)}catch{throw Error('ساختار فایل پشتیبان شناخته نشد. لطفاً از فایل خروجی کامل JSON برنامه استفاده کنید.')}
    const decoded=await Intake.decode(parsed,old||'');
    if(!active())return;
    const data=Migration.review([decoded],Date.now(),new Map());
    if(!active())return;
    if(data.plan&&!data.pending){
     show('پشتیبان «'+Intake.labels[info.kind]+'» آمادهٔ بارگذاری است',
      migrationSummary(data)+
      '<p class="rt mt">برای ترکیب هم‌زمان فایل‌های سرمایه، املاک و صرافی با یکدیگر از بخش «بررسی فایل‌های قبلی» استفاده کنید.</p>'+
      link('intake','ترکیب چند فایل (سرمایه + املاک + صرافی)','secondary full mt'));
     if($('#openIndependent'))$('#openIndependent').onclick=()=>{
      if(studioLocked||!modal.open)return;
      try{enterMigration(data,false,!!data.adjustments)}catch{toast('باز کردن دفتر مستقل ممکن نشد.')}
     };
     return;
    }
    show('بررسی پشتیبان '+Intake.labels[info.kind],'<div id="auditResult"></div>');
    const resBox=$('#auditResult');
    auditResult(resBox,data,info.kind==='s'?[file.name]:[],false);
    if(resBox.querySelector('#auditReset'))resBox.querySelector('#auditReset').onclick=()=>backupPage();
   },'فایل خوانده نشد.');
  const fi=$('#fileInput'),infoEl=$('#detectedBackupInfo'),pwWrap=$('#filePassWrap');
  if(fi)fi.onchange=async()=>{
   const file=fi.files[0];if(!file||!infoEl)return;
   infoEl.textContent='';if(pwWrap)pwWrap.hidden=false;
   try{
    if(file.size>64*1024*1024){infoEl.textContent='حجم فایل بیشتر از ۶۴ مگابایت است.';return}
    const obj=JSON.parse(await file.text());
    if(Protection.isJournal(obj?.format))infoEl.textContent='✓ پشتیبان کامل همهٔ دفترهای سرمایه پلاس — رمز برنامه هنگام ساخت فایل را وارد کنید.';
    else if(Protection.isBackup(obj?.format))infoEl.textContent='✓ پشتیبان تک‌دفتر سرمایه پلاس — رمز فایل را وارد کنید.';
    else if(obj?.Meta&&obj?.Summary){infoEl.textContent='⚠ این فایل خروجی تحلیلی Sarmaye AI است، نه پشتیبان دفتر.';if(pwWrap)pwWrap.hidden=true}
    else{
     const id=Intake.identify(obj);
     if(id.locked)infoEl.textContent='✓ پشتیبان رمزدار «'+Intake.labels[id.kind]+'» — رمز همان فایل را وارد کنید.';
     else{infoEl.textContent='✓ پشتیبان کامل بدون‌رمز «'+Intake.labels[id.kind]+'» — آمادهٔ بارگذاری مستقیم.';if(pwWrap)pwWrap.hidden=true}
    }
   }catch{infoEl.textContent='نوع فایل پس از فشردن «بررسی و ادامه» کنترل می‌شود.'}
  };
 };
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
function reviewRestore(events,at,label,targetKey=key){
 const destBlank=targetKey!=='studio.sandbox.1';
 const target=vault.validate(events,destBlank),snapshot=record;
 const existingRaw=targetKey===key?null:vault.current(targetKey);
 const existingEvents=targetKey===key?record.events:(existingRaw?vault.parse(existingRaw,targetKey).events:[]);
 if(targetKey==='studio.practice.2'&&!existingEvents.length&&duplicate252(events,vault.plusKey(false)))return;
 const diff=compareEvents(existingEvents,events);
 const destName=esc(Settings245.label(targetKey,true));
 const curNet=targetKey===key?all.summary.net:Book.read(existingEvents,destBlank,null,existingEvents).summary.net;
 const body='<p class="rt hint">'+destName+' · '+label+' · '+fd(at,{dateStyle:'short',timeStyle:'short'})+'</p><div class="preview">'+
 row('فقط در دفتر فعلی',fa(diff.onlyHere))+row('فقط در نسخهٔ انتخابی',fa(diff.onlyFile))+row('با محتوای متفاوت',fa(diff.changed))+
 (!diff.identical&&!diff.onlyHere&&!diff.onlyFile&&!diff.changed?'<p class="rt">ترتیب ثبت‌ها متفاوت است.</p>':'')+
 row('خالص فعلی به تومان',money(curNet))+row('خالص پس از بازیابی',money(target.summary.net))+'</div>'+
 (target.summary.unknown||all.summary.unknown?'<p class="rt">وام‌های با ماندهٔ نامشخص در محاسبه کسر نشده‌اند.</p>':'');
 if(diff.identical)return show('مقایسهٔ دفتر',body+'<p class="mt">هر دو نسخه یکسان‌اند. نیازی به بازیابی نیست.</p>');
 accessForm('تأیید بازیابی',(vault.secured()?currentPass():'')+body+restoreBalances(all.summary,target.summary)+restoreDetails(existingEvents,events,target)+'<p class="rt hint mt">تمام ثبت‌های '+destName+' با نسخهٔ انتخابی جایگزین می‌شوند. یک نسخه از وضعیت فعلی برای بازگشت در همین مرورگر می‌ماند.</p><label class="checkLine"><input required type="checkbox">جایگزینی '+destName+' را تأیید می‌کنم</label>','بازیابی هر سه بخش',async({active})=>{
   if(!active())return;
   if(snapshot!==record)throw Error('مقایسه را تکرار کنید.');
   if(targetKey!==key){
    localStorage.removeItem(plusResume);
    localStorage.setItem(preference,targetKey==='studio.practice.2'?'blank':'sample');
    blank=targetKey==='studio.practice.2';key=targetKey;load();
   }
   await save(events,true);
   if(active()){if(targetKey==='studio.practice.2'||targetKey===vault.plusKey(false))Books252.reveal(targetKey);render();backupPage();toast('دفتر بازیابی شد.')}
 },'بازیابی انجام نشد.');
}
(async()=>{
 try{
  device=await deviceStore(localStorage);
  vault=journalStore(device,Protection,Book,PlusOffline.beforeMigration);
  if(!vault.secured())launch();
  else if(vault.direct())await openDirect();
  else lockScreen(true);
 }catch{failClosed()}
 $('#bootNotice').remove();
})();
