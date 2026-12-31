'use strict';
const PlusOffline=(()=>{
 const version='25.3';
 const independent=()=>navigator.standalone===true||window.matchMedia?.('(display-mode: standalone)').matches===true;
 const scope=new URL('./',location.href).href,worker=new URL('sw.js',scope).href;
 const publicApp=scope==='https://ahmadr59-ops.github.io/Sarmaye-PLUS/';
 // Keep the installed app identity after following the release link.
 if([scope,scope+'index.html'].includes(location.href.split(/[?#]/)[0])&&['?v='+version,'?v=25.2','?v=25.1','?v=25.0','?v=24.9','?v=24.8','?v=24.7','?v=24.6','?v=23.0','?v=22.0','?v=16.0','?v=16.1','?v=16.2','?v=16.3','?v=17.0','?v=17.5','?v=17.5.1','?v=17.6','?v=18.0','?v=18.1','?v=18.2','?v=19.0','?v=19.1','?v=20.0','?v=21.0','?v=21.1','?v=21.2','?v=21.3','?v=21.4','?v=21.5','?v=21.6','?v=21.7','?v=21.8','?v=21.9'].includes(location.search)){
   try{history.replaceState(history.state,'',scope+location.hash)}catch{}
 }
 const check='sarmaye-plus-check-1';
 function statusText(){
   return navigator.onLine?'اتصال شبکه برقرار است':'اتصال شبکه قطع است';
 }
 function ask(sw){
   return new Promise((resolve,reject)=>{
    const channel=new MessageChannel(),port=channel.port1;
    const finish=result=>{clearTimeout(timer);port.close();result?resolve(result):reject(Error())};
    const timer=setTimeout(()=>finish(null),8000);
    port.onmessage=e=>finish(e.data?.type===check?e.data:null);
    try{sw.postMessage(check,[channel.port2])}catch{finish(null)}
   });
 }
 function untilActive(sw){
   return new Promise((resolve,reject)=>{
     const done=ok=>{clearTimeout(timer);sw.removeEventListener('statechange',read);ok?resolve():reject(Error())};
     function read(){if(sw.state==='activated')done(true);if(sw.state==='redundant')done(false)}
     const timer=setTimeout(()=>done(false),30000);
     sw.addEventListener('statechange',read);read();
   });
 }
 async function checkDelivery(revision){
   if(!revision)return false;
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),6000);
   try{
     await Promise.all(['index.html','style.css','access.js'].map(async file=>{
       const response=await fetch(new URL(file,scope),{
         mode:'same-origin',credentials:'omit',cache:'no-store',redirect:'error',
         signal:ctrl.signal,headers:{'X-Plus-Check':String(version)}
       });
       if(!response.ok||response.headers.get('X-Plus-Package')!==revision||
          (await response.arrayBuffer()).byteLength===0)throw Error('Missing local response');
     }));
     return true;
   }catch{return false}
   finally{clearTimeout(timer);ctrl.abort()}
 }
 function older(candidate){
   // Compare the numeric release before the optional release-candidate suffix.
   const parts=String(candidate).split('-')[0].split('.').map(Number);
   const target=version.split('-')[0].split('.').map(Number);
   for(let i=0;i<target.length;i++){
     if((parts[i]||0)!==target[i])return (parts[i]||0)<target[i];
   }
   return false;
 }
 // Keep the legacy rollback guard for the build preceding statement safeguards.
 const rollback=info=>older(info.version)||(info.version===version&&info.revision==='52fb5b049157fc9b23d38466');
 const recovery='خطر بازگشت به نسخهٔ قدیمی. پیش از بستن برنامه پشتیبان رمزدار بگیرید. داده‌ها را پاک نکنید. از نسخهٔ قدیمی برای ثبت استفاده نکنید. نسخهٔ ۲۵٫۳ یا نسخهٔ سازگار را در همین مرورگر و نشانی بازیابی کنید.';
 const watched=new WeakSet(),warned=new WeakSet();
 function watch(r){
   if(!r||r.scope!==scope||watched.has(r))return;
   watched.add(r);
   const review=async sw=>{
    if(!sw||sw.scriptURL!==worker||warned.has(sw))return;
    if(sw.state==='installing'){
     sw.addEventListener('statechange',()=>review(sw),{once:true});
     return;
    }
    const info=await ask(sw).catch(()=>null);
    if(!info||!rollback(info)||warned.has(sw)||![r.waiting,r.installing,r.active].includes(sw))return;
    warned.add(sw);
    const box=document.getElementById('offlineState');
    if(box){box.textContent=recovery;box.className='warn'}
    if(document.getElementById('rollbackNotice'))return;
    const notice=document.createElement('dialog'),message=document.createElement('p'),close=document.createElement('button');
    notice.id='rollbackNotice';notice.setAttribute('aria-label','هشدار بازگشت نسخه');
    message.textContent=recovery;close.textContent='متوجه شدم';close.className='primary full mt';
    close.onclick=()=>notice.close();notice.onclose=()=>notice.remove();
    notice.append(message,close);document.body.append(notice);notice.showModal();
   };
   r.addEventListener('updatefound',()=>review(r.installing));
   review(r.waiting||r.installing);
   navigator.serviceWorker.addEventListener('controllerchange',()=>review(navigator.serviceWorker.controller));
 }
 async function inspect(install=false){
   if(!window.isSecureContext||!navigator.serviceWorker||!window.crypto?.subtle)return 'unsupported';
   if(location.search||!['', 'index.html'].includes(location.href.split('#')[0].slice(scope.length)))return 'address';
   const api=navigator.serviceWorker;
   let r=await api.getRegistration(scope);
   if(r&&(r.scope!==scope||[r.active,r.waiting,r.installing].some(x=>x&&x.scriptURL!==worker)))return 'other';
   if(!r&&!install)return 'off';
   if(!r){
     try{r=await api.register(worker,{scope,updateViaCache:'none'})}
     catch{return 'registration'}
   }
   else if(install&&r.active&&!r.installing&&(publicApp||!r.waiting)&&navigator.onLine)await r.update().catch(()=>{});
   watch(r);
   if(r.installing&&(!r.active||publicApp))await untilActive(r.installing);
   if(r.active&&r.installing)return 'checking';
   if(r.waiting){
     const pending=await ask(r.waiting);
     if(rollback(pending))return 'old';
     return 'pending';
   }
   if(!r.active)return 'failed';
   if(r.active.state!=='activated')await untilActive(r.active);
   if(r.active.scriptURL!==worker)return 'other';
   const result=await ask(r.active);
   if(!result.ok)return 'incomplete';
   if(rollback(result))return 'old';
   if(String(result.version)!==version){
     if(r.waiting||r.installing)return 'checking';
     return !older(result.version)&&r.active===api.controller?'newer':'old';
   }
   if(!api.controller||api.controller.scriptURL!==worker)return 'reload';
   if(!await checkDelivery(result.revision))return 'delivery';
   if(r.active!==api.controller)return 'reload';
   return r.waiting||r.installing?'checking':'ready';
 }
 let running;
 function verify(install){
   if(!running){
     let timer;
     const limit=new Promise(resolve=>{timer=setTimeout(()=>resolve('failed'),30000)});
     running=Promise.race([inspect(install),limit]).catch(()=>'failed').finally(()=>{
       clearTimeout(timer);running=null;
     });
   }
   return running;
 }
 // Home-screen launches can have their own storage and registration.
 // Prepare the static package inside that context, even before first unlock.
 if(navigator.serviceWorker){
   navigator.serviceWorker.getRegistration(scope).then(watch).catch(()=>{});
   const hadController=!!navigator.serviceWorker.controller;
   navigator.serviceWorker.addEventListener?.('controllerchange',()=>{
     if(hadController&&typeof modal!=='undefined'&&!modal.open&&typeof toast==='function'){
       verify(false).then(state=>toast(state==='old'?'نسخهٔ قدیمی ناسازگار است. داده‌ها را پاک نکنید؛ نسخهٔ سازگار را بازیابی کنید.':'نسخه تغییر کرد. پیش از بازخوانی، سازگاری را بررسی کنید.'));
     }
   });
 }
 if(independent()&&navigator.onLine)verify(true);
 else if(publicApp&&navigator.onLine&&navigator.serviceWorker){
   // Refresh an existing browser installation without enrolling visitors.
   navigator.serviceWorker.getRegistration(scope).then(r=>{
     if(r?.scope===scope)verify(true);
   }).catch(()=>{});
 }
 let lastCheck='';
 function summary(){
  if(!navigator.serviceWorker||!window.isSecureContext)return 'آفلاین در دسترس نیست';
  if(!navigator.serviceWorker.controller)return 'آفلاین آماده نیست';
  return lastCheck==='ready'?'آفلاین آماده است':lastCheck==='newer'?'نسخهٔ جدید آماده است':'آفلاین بررسی نشده';
 }
 function panel(){
   const installed=independent();
   const guide='<ol><li>در Safari روی اشتراک‌گذاری بزنید.</li><li>گزینهٔ <bdi>Add to Home Screen</bdi> را انتخاب کنید. اگر <bdi>Open as Web App</bdi> را دیدید، آن را روشن کنید و <bdi>Add</bdi> را بزنید.</li><li>از آیکون PLUS وارد شوید و همان‌جا «آماده‌سازی آفلاین» را بزنید.</li></ol>';
   const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
   const android=/Android/.test(navigator.userAgent);
   const guides=[['آیفون',guide],['اندروید','<p class="rt">در منوی مرورگر «نصب برنامه» یا «افزودن به صفحهٔ اصلی» را انتخاب کنید و از آیکون برنامه وارد شوید.</p>'],['رایانه','<p class="rt">در صورت وجود، از نماد نصب کنار نوار نشانی یا گزینهٔ نصب برنامه در منوی مرورگر استفاده کنید.</p>']];
   const preferred=ios?0:android?1:2;
   const how=[preferred,...[0,1,2].filter(i=>i!==preferred)].map(i=>'<details><summary>راهنمای نصب روی '+guides[i][0]+'</summary>'+guides[i][1]+'</details>').join('');
   const content='<div class="installPanel"><div class="installTitle"><img src="./plus-180.png" width="56" height="56" alt=""><div><b>Sarmaye PLUS</b><small>نسخهٔ ۲۵٫۳ · '+(installed?'اجرای مستقل':'در مرورگر')+'</small></div></div>'+
    '<div class="leaseCard"><div id="offlineState" role="status" aria-live="polite"></div><small id="plusNetwork"></small>'+
    '<button type="button" class="primary full mt" id="prepareOffline">آماده‌سازی آفلاین</button></div>'+
    (installed?'':how)+(vault.secured()?row('قفل محلی','فعال'):row('قفل محلی','غیرفعال')+link('security','تنظیم قفل برنامه','secondary full mt'))+
    '<p class="rt mt">فقط فایل‌های اجرای برنامه برای استفادهٔ آفلاین ذخیره می‌شوند. پیش از جابه‌جایی بین مرورگر و آیکون، فایل پشتیبان رمزدار بگیرید.</p>'+
    '<details><summary>چطور بدون اینترنت امتحان کنم؟</summary><p class="rt">بعد از آماده‌سازی، یک هزینهٔ ساختگی در دفتر ذخیره‌شده ثبت کنید. اینترنت و وای‌فای را قطع کنید، برنامه را ببندید و از آیکون باز کنید. با رمز وارد شوید و ثبت و مانده را بررسی کنید. اگر باز نشد، دوباره آنلاین شوید و داده‌های مرورگر را پاک نکنید.</p></details></div>';
   if(studioLocked){
     if(!vault?.secured()||pending)return;
     // This panel is static and contains no journal or account details.
     modal.innerHTML='<div class="between dialogHead"><h2 id="dialogTitle">نصب و کار آفلاین</h2><button type="button" class="plain" id="dismissInstall">بستن</button></div><div class="dialogBody">'+content+'</div>';
     $('#dismissInstall').onclick=()=>modal.close();
     modal.showModal();
   }else show('نصب و به‌روزرسانی',content);
   const box=$('#offlineState'),button=$('#prepareOffline'),network=$('#plusNetwork');
   const labels={
    off:'هنوز برای استفادهٔ آفلاین آماده نشده است.',
    unsupported:'این محیط اجازهٔ اجرای آفلاین نمی‌دهد. در Safari امتحان کنید.',
    other:'یک برنامهٔ دیگر این نشانی را مدیریت می‌کند. تغییری اعمال نشد.',
    address:'برنامه را از نشانی اصلی و بدون پارامتر باز کنید.',
    ready:installed?'آزمون فایل‌های آفلاین موفق بود. حالا با اینترنت قطع از آیکون وارد شوید.':'آزمون فایل‌ها در مرورگر موفق بود. نتیجه را از آیکون برنامه هم بررسی کنید.',
    delivery:'فایل‌های محلی به این پنجره نرسیدند. با اینترنت از آیکون وارد شوید و دوباره امتحان کنید.',
    old:recovery,
    checking:'سازگاری نسخهٔ در حال دریافت هنوز تأیید نشده است. پیش از بستن، دوباره بررسی کنید.',
    newer:'نسخهٔ جدید آماده است. با اجرای آن برنامه دوباره باز می‌شود. تغییرات ذخیره‌نشده از دست می‌روند.',
    reload:'فایل‌ها دریافت شدند. برای ادامه، برنامه را دوباره باز کنید.',
    pending:'نسخهٔ جدید در انتظار است. همهٔ پنجره‌های برنامه را ببندید و دوباره وارد شوید.',
    incomplete:'بعضی فایل‌ها ناقص‌اند. با اینترنت دوباره آماده‌سازی کنید.',
    registration:'مرورگر یا میزبان اجازهٔ راه‌اندازی اجرای آفلاین را نداد.',
    failed:'آماده‌سازی تأیید نشد. اتصال اینترنت و اجازهٔ ذخیره‌سازی این سایت را بررسی کنید.'
   };
   const update=()=>{network.textContent=statusText()};
   update();
   const controller=new AbortController();
   for(const event of ['offline','online'])window.addEventListener(event,update,{signal:controller.signal});
   modal.addEventListener('close',()=>controller.abort(),{once:true});
   async function run(install){
    button.disabled=true;box.className='';
    box.textContent=install?'در حال آماده‌سازی و بررسی فایل‌ها…':'در حال بررسی…';
    const result=await verify(install);
    if(!box.isConnected||!modal.open)return;
    lastCheck=result;box.textContent=labels[result];box.className=result==='ready'?'ready':result==='off'?'':'warn';
    const restart=result==='newer'||result==='reload';
    button.hidden=['other','unsupported','address'].includes(result);
    button.textContent=result==='reload'?'باز کردن دوباره':restart?'باز کردن نسخهٔ جدید':result==='ready'?'بررسی به‌روزرسانی':result==='off'?'آماده‌سازی آفلاین':'بررسی دوباره';
    button.onclick=restart?()=>location.reload():()=>run(true);
    button.disabled=false;
   }
   navigator.serviceWorker?.addEventListener?.('controllerchange',async()=>{
     if(running)await running;
     if(modal.open&&box.isConnected)run(false);
   },{signal:controller.signal});
   run(installed&&navigator.onLine);
 }
 // A new network response can still be controlled by an old offline reader.
 // Do not change the on-disk format until the controlling package can read it.
 async function beforeMigration(){
   if(!navigator.serviceWorker&&!independent())return;
   const state=await verify(false);
   if(state==='ready'||state==='off'&&!independent()&&!navigator.serviceWorker?.controller)return;
   throw Object.assign(Error('ارتقای دفتر متوقف شد. نسخهٔ آفلاین سازگار هنوز تأیید نشده است. داده‌ها را پاک نکنید. با اینترنت از «نصب و کار آفلاین» بررسی به‌روزرسانی را بزنید و پس از آماده شدن نسخهٔ سازگار، همهٔ پنجره‌های برنامه را ببندید و دوباره وارد شوید.'),{code:'OFFLINE_MIGRATION'});
 }
 return {panel,beforeMigration,summary};
})();
