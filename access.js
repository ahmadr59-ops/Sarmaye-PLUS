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
   resumePlus();load();studioLocked=false;
   if(savedPage&&Object.hasOwn(pages,savedPage))page=savedPage;
   render();
   gate.replaceChildren();gate.hidden=true;shell.hidden=false;returnAuto=false;
 }catch{failClosed()}
}
function lockScreen(auto=false){
 cover();returnAuto=auto;
 const hasBio=vault.paired(),pinMode=isPinMode();
 const appTitle=(typeof getAppName==='function'&&getAppName())||'سرمایه پلاس';
 const delayDetails='<details id="loginDelayBox" class="loginOptions"><summary>زمان قفل خودکار · '+delays[String(lockMinutes())]+'</summary>'+delayField()+'</details>';
 gate.innerHTML='<form class="panel" id="login">'+
  (hasBio?'<button type="button" class="lockSymbol bioSymbol" id="lockIconBtn" aria-label="ورود با Face ID">'+I('faceid',30)+'</button>':'<div class="lockSymbol">'+I('hidden',30)+'</div>')+
  '<h1>'+esc(appTitle)+'</h1>'+
  '<p class="rt loginSub">'+(hasBio?'با Face ID یا پین وارد شوید':'پین یا رمز برنامه را وارد کنید')+'</p>'+
  (hasBio?
   '<button type="button" class="full mt primary faceIdBtn" id="deviceLogin">'+I('faceid',22)+'ورود با Face ID / اثر انگشت</button>'+
   issueBox+
   '<details id="passFallback" class="loginMore"><summary>'+(pinMode?'ورود با پین عددی':'ورود با رمز برنامه')+'</summary>'+
    pwField('loginPass',pinMode?'پین یا رمز برنامه':'رمز برنامه',false,pinMode)+
    '<button type="submit" class="full secondary">ورود</button>'+
    delayDetails+
   '</details>':
   pwField('loginPass',pinMode?'پین یا رمز برنامه':'رمز برنامه',false,pinMode)+
   issueBox+
   '<button type="submit" class="full primary">ورود</button>'+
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
 if($('#lockIconBtn'))$('#lockIconBtn').onclick=()=>$('#deviceLogin')?.click();
 if(!document.hidden)attemptAuto();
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
   if(pw!==null)rememberPinMode(pw);
   if(document.hidden)return lockScreen(false);
   const saved=Number(choice)===lockMinutes()||rememberDelay(choice);
   launch();
   if(!saved)toast('ذخیرهٔ زمان قفل ممکن نشد. تنظیم قبلی باقی ماند.');
   if(pw!==null&&vault.needsBioUpgrade?.())openEnrollStep(true);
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
 if(leaving)return lockScreen(true);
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
   if(pw!==undefined&&(pw.trim().length<4||pw!==$('#passTwo').value)){
     issue.textContent='پین یا رمز باید حداقل ۴ رقم/نویسه باشد و با تکرار آن یکسان باشد.';return;
   }
   send.disabled=true;issue.textContent='در حال بررسی…';
   const active=()=>!studioLocked&&modal.open&&f.isConnected&&!ctrl.signal.aborted;
   try{await callback({pw,old,active,signal:ctrl.signal})}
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
     toast(mode==='prf'?'Face ID سخت‌افزاری (PRF) فعال شد.':'Face ID پایدار روی این دستگاه فعال شد.');
    }).catch(e=>{
     if(studioLocked||!modal.open||!btn.isConnected)return;
     btn.disabled=false;
     issue.textContent=e?.name==='NotAllowedError'?'ثبت Face ID لغو شد یا در تنظیمات دستگاه غیرفعال است. دوباره امتحان کنید.':(e?.name==='Error'&&e.message?e.message:'ثبت کلید انجام نشد. این مرورگر را بررسی کنید یا از پین/رمز استفاده کنید.');
    });
   };
}
function securityPage(){
 if(!vault.secured()){
   accessForm('قفل مشترک','<p class="rt hint">هر سه بخش روی این مرورگر رمزگذاری می‌شوند و پس از بستن کامل برنامه قفل می‌شوند. پین یا رمز فراموش‌شده قابل بازیابی نیست. ابتدا یک فایل پشتیبان بگیرید.</p>'+
   freshPass('پین عددی یا رمز برنامه')+delayField(localStorage.getItem(delayKey)===null?5:lockMinutes()),'فعال‌سازی قفل',async({pw,active,signal})=>{
     const delay=$('#lockDelay').value;
     await vault.enable(pw,key,raw,record,signal);
     rememberPinMode(pw);
     rememberDelay(delay);
     if(document.hidden)return lockScreen(false);
     if(!studioLocked){localStorage.setItem(preference,blank?'blank':'sample');load();render();if(active())modal.close();toast('قفل هر سه بخش فعال شد.')}
   },'فعال‌سازی انجام نشد.');
   delayHint();$('#lockDelay').onchange=delayHint;return;
 }
 const paired=vault.paired();
 const modeLabel=paired?(vault.bioMode()==='idb'?(vault.needsBioUpgrade?.()?'نیاز به به‌روزرسانی یک‌لمسی':'فعال · کلید پایدار دستگاه'):'فعال · سخت‌افزاری (PRF)'):'تنظیم نشده';
 show('قفل و ورود سریع','<div class="preview">'+row('قفل هر سه بخش','فعال')+row('Face ID / اثر انگشت',modeLabel)+'</div>'+
 delayField()+'<p class="rt">بستن کامل یا بارگذاری مجدد برنامه همیشه به ورود نیاز دارد.</p>'+
 actionBtn('now','قفل کردن','primary')+
 (paired?
  (isIOS()?'<p class="rt mt">در آیفون، باز کردن قفل با یک لمس سریع روی دکمهٔ Face ID انجام می‌شود.</p>':'<label class="checkLine mt"><input type="checkbox" id="autoLogin" '+(localStorage.getItem(autoKey)==='1'?'checked':'')+'>درخواست خودکار هنگام باز کردن</label>')+
  actionBtn('repairBio','بازسازی یک‌لمسی کلید Face ID','secondary')+
  actionBtn('removeKey','قطع ورود با Face ID','danger'):
  actionBtn('register','فعال‌سازی ورود با Face ID یا اثر انگشت')+'<p class="rt mt">سازگار با تمام نسخه‌های آیفون، آیپد و اندروید با ذخیرهٔ پایدار کلید روی دستگاه. ورود با پین یا رمز همیشه در دسترس است.</p>')+
 actionBtn('rekey','تغییر پین یا رمز برنامه'));
 delayHint();
 $('#lockDelay').onchange=e=>{
   if(!rememberDelay(e.target.value)){
    e.target.value=String(lockMinutes());
    toast('ذخیرهٔ زمان قفل ممکن نشد.');
   }else toast('زمان قفل ذخیره شد.');
   delayHint();
 };
 $('#now').onclick=()=>lockScreen(false);
 $('#rekey').onclick=()=>accessForm('تغییر پین یا رمز برنامه',currentPass()+freshPass('پین یا رمز جدید'),'ذخیرهٔ رمز',async({pw,old,active,signal})=>{
   await vault.change('password',old,pw,signal);rememberPinMode(pw);if(active()){securityPage();toast('پین یا رمز تغییر کرد.')}
 },'رمز فعلی بررسی نشد.');
 if(paired){
   if($('#autoLogin'))$('#autoLogin').onchange=e=>{try{localStorage.setItem(autoKey,e.target.checked?'1':'0')}catch{e.target.checked=false;toast('ذخیرهٔ تنظیم ممکن نشد.')}};
   $('#repairBio').onclick=()=>openEnrollStep(vault.needsBioUpgrade?.()||false);
   $('#removeKey').onclick=()=>accessForm('قطع ورود با Face ID','<p class="rt hint">کلید ورود سریع از این دفتر جدا می‌شود و کلید محلی دستگاه پاک می‌شود.</p>'+currentPass(),'قطع ورود با Face ID',async({old,active,signal})=>{
     await vault.change('remove',old,null,signal);localStorage.removeItem(autoKey);if(active())securityPage();
   },'رمز فعلی بررسی نشد.');
 }else $('#register').onclick=()=>accessForm('فعال‌سازی Face ID · گام ۱ از ۲','<p class="rt hint">ابتدا پین یا رمز فعلی برنامه را تأیید کنید تا در مرحلهٔ بعد فقط با یک‌بار اسکن Face ID ثبت شود.</p>'+currentPass(),'ادامه',async({old,active})=>{
   await vault.verify(old);
   if(active())openEnrollStep(false);
 },'رمز فعلی نادرست است.');
}
function activateBestRestoredBook(books){
 localStorage.removeItem(plusResume);
 if(books?.[vault.plusKey(false)]!=null&&vault.secured()&&vault.current(vault.plusKey(false))!==null){
  openPlus(false);
  return;
 }
 localStorage.setItem(preference,'blank');
 blank=true;key='studio.practice.2';
 load();render();window.scrollTo(0,0);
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
   blank=true;key='studio.practice.2';load();render();window.scrollTo(0,0);
   if(active())modal.close();toast('دفتر شخصی بازیابی و رمزگذاری شد.');
  },'بازیابی انجام نشد. حافظهٔ دستگاه را بررسی کنید.');
}
function restoreBundle(books,labels){
 accessForm('بازیابی همهٔ دفترها',labels+
  '<p class="rt">برای این دستگاه رمز تعیین کنید. تنظیمات ورود و صندوق پیامک منتقل نمی‌شوند.</p>'+
  freshPass('رمز برنامه روی این دستگاه'),'بازیابی همهٔ دفترها',async({pw,signal,active})=>{
   if(writing||!active()||vault.secured())throw Error('بازیابی یکجا فقط پیش از فعال‌سازی رمز مجاز است.');
   writing=true;
   try{
    // Clear any unsecured local demo/draft keys before installing the verified encrypted bundle.
    if(!vault.empty()){
     device.removeItem('studio.sandbox.1');
     device.removeItem('studio.practice.2');
    }
    await vault.install(pw,books,signal);
    rememberPinMode(pw);
   }finally{writing=false}
   if(studioLocked||document.hidden||!active())return lockScreen(false);
   try{
    localStorage.removeItem(plusResume);localStorage.setItem(preference,'blank');
    localStorage.removeItem(autoKey);localStorage.removeItem(delayKey);
   }catch{return lockScreen(false)}
   launch();
   activateBestRestoredBook(books);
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
  (!vault.secured()?actionBtn('restoreAll','بازیابی یکجا روی این دستگاه','primary'):actionBtn('replaceAllBtn','جایگزینی کامل همهٔ دفترها با این پشتیبان','danger'))+
  '<h3 class="mt">بررسی یک دفتر</h3>'+choices.map((k,i)=>actionBtn('recover'+i,name(k))).join('')+issueBox);
 if($('#restoreAll'))$('#restoreAll').onclick=()=>restoreBundle(books,labels);
 if($('#replaceAllBtn'))$('#replaceAllBtn').onclick=()=>accessForm('جایگزینی کامل همهٔ دفترها',labels+
  '<p class="rt hint">فایل پشتیبان با موفقیت باز شد. برای تأیید جایگزینی تمامی دفترهای فعلی با این فایل، <b>رمز فعلی برنامه در همین دستگاه</b> را وارد کنید.</p>'+
  pwField('currentPass','رمز فعلی برنامه در همین دستگاه')+'<label class="checkLine"><input required type="checkbox">جایگزینی کامل همهٔ دفترها را تأیید می‌کنم</label>',
  'جایگزینی کامل',async({old,signal,active})=>{
   if(writing||!active())throw Error('ثبت دیگری در جریان است.');
   writing=true;
   try{await vault.replaceAll(old,books,signal)}finally{writing=false}
   if(studioLocked||document.hidden||!active())return lockScreen(false);
   activateBestRestoredBook(books);backupPage();toast('همهٔ دفترها جایگزین شدند.');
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
 $('#makeFile').onclick=()=>accessForm('ساخت پشتیبان رمزدار','<p class="rt hint">'+bookLabel()+' · رمز فایل را جداگانه نگه دارید. بدون آن بازیابی ممکن نیست.</p>'+freshPass('پین یا رمز فایل'),'ساخت فایل',async({pw,active})=>{
   const text=await Protection.exportFile(pw,record.events,blank,record.transfer);
   if(text.length>64*1024*1024)throw Error('حجم فایل بیشتر از حد قابل بازیابی است.');
   if(!active())return;
   releaseFile();
   downloadUrl=URL.createObjectURL(new Blob([text],{type:'application/json'}));
   show('فایل آماده است','<p class="rt">رمزگشایی آزمایشی فایل موفق بود. برای نگهداری، فایل را ذخیره کنید.</p><a class="primary full mt fileButton" href="'+downloadUrl+'" download="'+(record.transfer?'Sarmaye-PLUS-'+(record.transfer.sample?'example':'import'):'studio-'+(blank?'practice':'sample'))+'-'+Date.now()+'.json">ذخیرهٔ فایل '+bookLabel()+'</a>');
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
    if(parsed?.format==='studio-journal-1'){
     if(!old||old.trim().length<4)throw Error('پین یا رمز فایل پشتیبان کامل (حداقل ۴ رقم/نویسه) را وارد کنید.');
     try{return await recoverDevice(text,old,active)}
     catch(e){throw Error(e?.message&&e.name==='Error'?e.message:'رمز درست نیست یا فایل معتبر نیست. دفتر تغییری نکرد.')}
    }
    if(parsed?.format==='sarmaye-plus-backup-1'||parsed?.format==='studio-backup-1'){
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
    if(obj?.format==='studio-journal-1')infoEl.textContent='✓ پشتیبان کامل همهٔ دفترهای سرمایه پلاس — رمز برنامه هنگام ساخت فایل را وارد کنید.';
    else if(obj?.format==='sarmaye-plus-backup-1'||obj?.format==='studio-backup-1')infoEl.textContent='✓ پشتیبان تک‌دفتر سرمایه پلاس — رمز فایل را وارد کنید.';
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
 const diff=compareEvents(existingEvents,events);
 const destName=vault.isPlus(targetKey)?plusLabel(targetKey===vault.plusKey(true)):targetKey==='studio.practice.2'?'دفتر شخصی':'دفتر نمونه';
 const curNet=targetKey===key?all.summary.net:readBook(existingEvents).summary.net;
 const body='<p class="rt hint">'+destName+' · '+label+' · '+fd(at,{dateStyle:'short',timeStyle:'short'})+'</p><div class="preview">'+
 row('فقط در دفتر فعلی',fa(diff.onlyHere))+row('فقط در نسخهٔ انتخابی',fa(diff.onlyFile))+row('با محتوای متفاوت',fa(diff.changed))+
 (!diff.identical&&!diff.onlyHere&&!diff.onlyFile&&!diff.changed?'<p class="rt">ترتیب ثبت‌ها متفاوت است.</p>':'')+
 row('خالص فعلی به تومان',money(curNet))+row('خالص پس از بازیابی',money(target.summary.net))+'</div>'+
 (target.summary.unknown||all.summary.unknown?'<p class="rt">وام‌های با ماندهٔ نامشخص در محاسبه کسر نشده‌اند.</p>':'');
 if(diff.identical)return show('مقایسهٔ دفتر',body+'<p class="mt">هر دو نسخه یکسان‌اند. نیازی به بازیابی نیست.</p>');
 accessForm('تأیید بازیابی',body+restoreBalances(all.summary,target.summary)+restoreDetails(existingEvents,events,target)+'<p class="rt hint mt">تمام ثبت‌های '+destName+' با نسخهٔ انتخابی جایگزین می‌شوند. یک نسخه از وضعیت فعلی برای بازگشت در همین مرورگر می‌ماند.</p><label class="checkLine"><input required type="checkbox">جایگزینی '+destName+' را تأیید می‌کنم</label>','بازیابی هر سه بخش',async({active})=>{
   if(snapshot!==record)throw Error('مقایسه را تکرار کنید.');
   if(targetKey!==key){
    localStorage.removeItem(plusResume);
    localStorage.setItem(preference,targetKey==='studio.practice.2'?'blank':'sample');
    blank=targetKey==='studio.practice.2';key=targetKey;load();
   }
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
