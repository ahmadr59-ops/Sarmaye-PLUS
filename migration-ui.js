'use strict';
// Temporary previews never write data. Only an explicit promotion creates a protected book.
let migrationSession=null;
function precisionSummary(changes,accepted,labels=[]){
 if(!changes?.length)return '';
 const exact=x=>hidden?'••••••':'<bdi dir="ltr">'+String(x).replace('.', '٫').replace(/[0-9]/g,n=>'۰۱۲۳۴۵۶۷۸۹'[+n])+'</bdi>';
 const line=(x,i)=>'<div class="trialDetail"><b>ردیف '+fa(x.row)+' سرمایه</b>'+
   (labels[i]?'<div><bdi>'+esc(labels[i].replace(/[0-9]/g,n=>'۰۱۲۳۴۵۶۷۸۹'[+n]))+'</bdi></div>':'')+
   row('مبلغ فایل',exact(x.before))+row(accepted?'مبلغ تأییدشده':'مبلغ پیشنهادی',exact(x.after))+'</div>';
 return '<section class="migrationStop"><strong>کسری ریال · مبالغ به تومان</strong>'+
   (accepted?'': '<p>بررسی روی کپی موقت با نزدیک‌ترین ریال انجام شده است. فایل اصلی تغییری نکرده است.</p>')+
   line(changes[0],0)+(changes.length>1?'<details><summary>'+fa(changes.length-1)+' ردیف دیگر</summary>'+changes.slice(1).map((x,i)=>line(x,i+1)).join('')+'</details>':'')+
   (accepted?'':'<small>اختلاف هر ردیف حداکثر نیم ریال است. مبلغ پیشنهادی را با رسید تطبیق دهید.</small>')+'</section>';
}
function migrationSummary(data,live=false){
 const {plan,issues,counts,omitted}=data;
 if(!plan)return '<section class="migrationStop"><b>انتقال انجام نشد</b>'+issues.map(x=>'<p>'+esc(x)+'</p>').join('')+'<p>دفتر فعلی تغییری نکرد.</p></section>';
 const n=k=>plan.events.filter(e=>e.kind===k).length;
 const payouts=plan.events.filter(e=>e.kind==='payPartner'&&!e.external);
 const shared=plan.events.filter(e=>e.owner).length,variable=plan.events.filter(e=>e.installments).length;
 const locations=plan.events.find(e=>e.kind==='custody')?.locations;
 const detail=plan.checks.map(x=>row(esc(x.label),money(x.after)+(x.unit==='واحد'?' واحد':''))).join('');
 return (live?precisionSummary(data.adjustments,true):'')+'<section class="migrationInfo"><h3>'+(live?'نتیجهٔ انتقال آزمایشی':'آمادهٔ انتقال آزمایشی')+'</h3>'+
 row('ردیف بانکی تطبیق‌یافته',fa(plan.covered)+' از '+fa(counts.tx))+
 row('ثبت‌های دفتر مستقل',fa(plan.events.length))+
 row('خالص دارایی در لحظهٔ انتقال',money(plan.net)+' تومان')+
 (shared?row('ملک شراکتی',fa(shared)+' · طلب و بدهی شریک جدا محاسبه شده‌اند'):'')+
 (payouts.length?'<details><summary>تسویه با بانک · '+fa(payouts.filter(e=>!e.split||e.split.index===1).length)+'</summary>'+payouts.map(e=>
   '<div class="preview">'+row(fd(e.at,{dateStyle:'short'}),money(e.amount)+' تومان')+
   row(e.direction==='in'?'شناسهٔ واریز':'شناسهٔ برداشت',hidden?'••••':esc(plan.origins.get(e.id)[0]))+
   row('شناسهٔ املاک',hidden?'••••':esc(e.split?.id??e.id.slice(8)))+'</div>').join('')+'</details>':'')+
 (locations?row('محل‌های نگهداری ارز',fa(locations.length)+' محل · '+fa(n('relocate'))+' جابه‌جایی'):'')+
 (variable?row('برنامهٔ اقساط متغیر',fa(variable)+' وام'):'')+
 '<details><summary>جزئیات انتقال و مانده‌ها</summary>'+
 row('حساب‌های مستقل',fa(n('newAccount')))+row('انتقال بین حساب‌ها',fa(n('transfer')))+
 row('وام‌ها',fa(n('loan')))+row('پرداخت قسط',fa(n('payment')))+row('معامله‌های ارزی',fa(n('buy')+n('sell')+n('order')))+
 (n('budget')?row('سقف‌های بودجهٔ ماهانه',fa(n('budget'))):'')+(n('fxCount')?row('شمارش‌های قبلی ارز',fa(n('fxCount'))):'')+
 row('املاک',fa(n('newPlace')))+row('قراردادها',fa(n('lease')))+row('تمدیدها',fa(n('renewal')))+row('قراردادهای پایان‌یافته',fa(n('closeLease')))+row('تسویهٔ شریک خارج از بانک',fa(n('payPartner')-payouts.length))+row('دریافت اجاره',fa(n('rent')))+
 '<p class="rt">دو طرف انتقال یک عملیات‌اند. پرداخت قسط می‌تواند شامل چند ردیف بانکی باشد. افتتاح حساب، قرارداد و نرخ ارز هم در شمار ثبت‌های دفتر می‌آیند.</p>'+
 '<h3 class="mt">'+(data.adjustments?'تطبیق با کپی موقت':'مانده‌های برابر در مبدأ و مقصد')+'</h3><p class="rt">مبالغ به تومان</p>'+detail+'</details>'+
 '<details><summary>چه چیزهایی وارد دفتر نمی‌شوند؟</summary>'+omitted.map(x=>'<p class="rt">'+esc(x)+'</p>').join('')+'</details>'+
 (live?row('ثبت‌های بعد از انتقال',fa(record.events.length-plan.events.length)):'')+
 '<p class="rt mt">پیش‌نمایش موقت است. برای ادامه در روزهای بعد، پیش از خروج یا رفتن به پس‌زمینه «ذخیرهٔ رمزدار» را بزنید.</p>'+
 (live?'':actionBtn('openIndependent',data.adjustments?(data.adjustments.length===1?'تأیید مبلغ و باز کردن پیش‌نمایش':'تأیید '+fa(data.adjustments.length)+' مبلغ و باز کردن پیش‌نمایش'):'باز کردن دفتر مستقل','primary'))+'</section>';
}
function enterMigration(data,sample,approved=false){
 if(data.adjustments&&approved!==true)return;
 if(migrationSession||studioLocked||writing||!data.plan||data.issues.length)return;
 const draft={events:structuredClone(data.plan.events)};
 const check=vault.validate(draft.events,true);
 if(check.summary.net!==data.plan.net)throw Error('ماندهٔ دفتر مقصد تغییر کرد.');
 migrationSession={previous:{record,raw,blank,page,period,hidden},data,sample};
 blank=true;record=draft;raw=null;page='home';period=30;
 try{
  render();modal.close();modal.replaceChildren();window.scrollTo(0,0);
 }catch(e){leaveMigration(false);render();throw e}
}
function leaveMigration(redraw=true){
 if(!migrationSession)return;
 ({record,raw,blank,page,period,hidden}=migrationSession.previous);
 migrationSession=null;
 if(redraw){
  modal.close();modal.replaceChildren();render();window.scrollTo(0,0);
  toast('به دفتر قبلی برگشتید. تغییرات موقت کنار گذاشته شد.');
 }
}
function migrationBar(){
 if(!migrationSession)return record.transfer?plusBar():'';
 return '<div class="migrationBar"><div><strong>دفتر مستقل · '+(migrationSession.sample?'نمونه':'موقت')+'</strong>'+
 '<small>تغییرات ذخیره نمی‌شوند</small></div><div>'+keepButton()+link('migrationReport','گزارش انتقال','plain')+
 link('leaveMigration','بازگشت به دفتر قبلی','secondary')+'</div></div>';
}
function migrationMenu(){
 return panel('دفتر مستقل',link('migrationReport','گزارش انتقال','block full')+
 link('list:home','تاریخچه و جست‌وجو','block full')+link('report','گزارش مالی','block full')+
 link('undoList','سوابق برگشت','block full')+
 link('leaveMigration','بازگشت به دفتر قبلی','secondary full mt')+
 '<p class="rt mt">بدون ذخیره، پیش‌نمایش با خروج یا رفتن به پس‌زمینه پاک می‌شود.</p>');
}
function migrationOrigin(id){
 const refs=sourceIds(id);
 if(!refs||hidden)return '';
 return '<details><summary>شناسه‌های بانکی مبدأ</summary>'+refs.map(x=>'<p class="rt"><bdi>'+esc(x)+'</bdi></p>').join('')+'</details>';
}
function showMigrationReport(){
 if(migrationSession)show('گزارش انتقال',migrationSummary(migrationSession.data,true)+
 '<p class="rt mt">برای دیدن شناسهٔ مبدأ، ثبت بانکی را در تاریخچه باز کنید.</p>'+link('list:home','مشاهدهٔ ثبت‌ها','secondary full mt'));
}

// The original journal and the synthetic example never share an import slot.
const plusResume='studio.plus.resume.1';
const plusLabel=sample=>sample?'نمونهٔ ذخیره‌شده':'دفتر منتقل‌شده';
const savedOrigins=new WeakMap();
function sourceIds(id){
 if(migrationSession)return migrationSession.data.plan.origins.get(id);
 const t=record?.transfer;
 if(!t)return;
 if(!savedOrigins.has(t))savedOrigins.set(t,new Map(t.origins));
 return savedOrigins.get(t).get(id);
}
function keepButton(){
 if(!migrationSession)return '';
 return link('keepPlus',vault.current(vault.plusKey(migrationSession.sample))?'دفتر قبلاً ذخیره شده':'ذخیرهٔ رمزدار','primary');
}
function savedLinks(){
 if(!vault.secured())return '';
 const list=[false,true].filter(sample=>vault.current(vault.plusKey(sample))!==null);
 return list.length?panel('Sarmaye PLUS',list.map(sample=>link('openPlus:'+(sample?'example':'import'),plusLabel(sample),'block full')).join('')):'';
}
function plusBar(){
 return '<div class="migrationBar"><div><strong>'+plusLabel(record.transfer.sample)+'</strong><small>رمزدار · روی این مرورگر</small></div>'+
 link('backups','پشتیبان و بازیابی','secondary')+'</div>';
}
function plusMenu(){
 return panel('Sarmaye PLUS',[['plusReport','گزارش انتقال'],['list:home','تاریخچه و جست‌وجو'],['report','گزارش مالی'],['undoList','سوابق برگشت'],['offline','نصب و کار آفلاین'],['security','قفل و ورود سریع'],['leavePlus','بازگشت به دفتر قبلی']].map(([a,t])=>link(a,t,'block full')).join('')+
 '<p class="rt mt">با بازگشت، این دفتر حفظ می‌شود. از «بیشتر» دوباره آن را باز کنید. برای بازیابی پس از پاک شدن داده‌های مرورگر، فایل پشتیبان را جداگانه ذخیره کنید.</p>');
}
function plusReport(){
 const t=record.transfer;
 if(!t)return;
 show('گزارش انتقال',precisionSummary(t.adjustments,true)+'<div class="preview">'+row('تاریخ ذخیره',fd(t.at,{dateStyle:'short'}))+
 row(t.historical?'ردیف‌های مالی مبدأ':'ردیف بانکی تطبیق‌یافته',fa(t.covered))+row('ثبت‌های منتقل‌شده',fa(t.count))+
 row('ثبت‌های بعد از انتقال',fa(record.events.length-t.count))+
 row('خالص هنگام انتقال',money(t.net))+row('خالص فعلی',money(all.summary.net))+'</div>'+
 (t.historical&&Array.isArray(t.review)?'<details><summary>تطبیق مانده‌ها</summary>'+t.review.map(x=>'<p class="rt">'+(hidden?'••••':esc(String(x)))+'</p>').join('')+'</details>':'')+
 '<details><summary>موارد خارج از انتقال</summary>'+t.omitted.map(x=>'<p class="rt">'+esc(x)+'</p>').join('')+'</details>'+
 link('list:home','مشاهدهٔ ثبت‌ها','secondary full mt'));
}
function resumePlus(){
 const slot=localStorage.getItem(plusResume);
 if(vault.isPlus(slot)){
   if(!vault.secured()||vault.current(slot)===null)throw Error('دفتر محفوظ در دسترس نیست.');
   blank=true;key=slot;
 }
 else{blank=usePersonal();key=currentKey()}
}
function openPlus(sample){
 if(studioLocked||writing||migrationSession||!vault.secured())return;
 const dest=vault.plusKey(sample),text=vault.current(dest);
 if(text===null)return;
 const next=vault.parse(text,dest);
 try{localStorage.setItem(plusResume,dest)}catch{toast('دفعهٔ بعد از بخش بیشتر وارد شوید.')}
 key=dest;blank=true;record=next;raw=text;page='home';period=30;
 modal.close();modal.replaceChildren();render();window.scrollTo(0,0);
}
function leavePlus(){
 if(!record.transfer)return;
 try{
   localStorage.removeItem(plusResume);
   blank=usePersonal();key=currentKey();load();
   page='more';render();window.scrollTo(0,0);
 }catch{failClosed()}
}
function keepPlus(){
 if(!migrationSession)return;
 const {data,sample,previous}=migrationSession;
 const plan=data.plan;
 if(vault.current(vault.plusKey(sample))!==null){
   show('دفتر قبلاً ذخیره شده است','<p>برای جلوگیری از جایگزینی، این پیش‌نمایش جدا باقی می‌ماند. برای دیدن دفتر ذخیره‌شده، به دفتر قبلی برگردید و «بیشتر» را باز کنید.</p>'+link('close','ادامهٔ پیش‌نمایش','secondary full mt'));
   return;
 }
 const transfer={version:1,pricingVersion:2,reviewVersion:1,id:crypto.randomUUID(),sample,at:Date.now(),net:plan.net,count:plan.events.length,
   origins:[...plan.origins],covered:plan.covered,omitted:data.omitted,
   ...(data.adjustments?{adjustments:data.adjustments}:{})};
 const next={events:record.events,transfer};
 if(!compareEvents(plan.events,next.events.slice(0,transfer.count)).identical)return toast('سوابق مبدأ تغییر کرده‌اند.');
 preparePlus(next,previous);
}
function preparePlus(next,previous,fromFile=false){
 const sample=next.transfer.sample,dest=vault.plusKey(sample),secured=vault.secured();
 vault.parse(JSON.stringify(next),dest);
 const target=vault.validate(next.events,true);
 const tip=secured?'قفل فعلی برنامه از این دفتر هم محافظت می‌کند.':'یک رمز برای قفل برنامه بسازید. دفترهای قبلی هم رمزگذاری می‌شوند. رمز فراموش‌شده قابل بازیابی نیست.';
 accessForm(fromFile?'بازیابی دفتر PLUS':'ذخیرهٔ رمزدار',
 '<div class="preview">'+row(plusLabel(sample),fa(next.events.length)+' ثبت')+row(target.summary.unknown?'خالص با بدهی‌های مشخص به تومان':'خالص دارایی به تومان',money(target.summary.net))+'</div>'+
 '<p class="rt hint">'+tip+'</p><p class="rt">فقط روی این مرورگر ذخیره می‌شود. برای بازیابی در دستگاه دیگر فایل پشتیبان بگیرید.</p>'+
 (secured?'':freshPass('رمز برنامه · حداقل ۱۰ نویسه')),fromFile?'بازیابی در دفتر جداگانه':'ذخیره روی این دستگاه',
 async({pw,active,signal})=>{
   if(!active()||writing||vault.secured()!==secured||vault.current(dest)!==null)throw Error('وضعیت دفتر تغییر کرده است.');
   const context=migrationSession;
   writing=true;
   try{
     if(secured)await vault.commit(dest,null,next,signal);
     else await vault.enable(pw,key,previous.raw,previous.record,signal,next);
   }finally{writing=false}
   if(studioLocked||document.hidden||migrationSession!==context)return lockScreen(false);
   if(context)leaveMigration(false);
   openPlus(sample);
   toast('دفتر رمزدار ذخیره شد.');
 },'ذخیره انجام نشد. دفتر قبلی را بررسی کنید.');
}
function restorePlus(d){
 const next={events:d.events,transfer:d.transfer},sample=d.transfer.sample,dest=vault.plusKey(sample);
 vault.parse(JSON.stringify(next),dest);
 if(vault.current(dest)===null)return preparePlus(next,{raw,record},true);
 if(key!==dest)throw Error('ابتدا از «بیشتر» وارد «'+plusLabel(sample)+'» شوید و فایل را همان‌جا بررسی کنید.');
 if(!vault.sameTransfer(record,next))throw Error('این فایل مربوط به انتقال دیگری است. دفتر فعلی تغییر نکرد.');
 reviewRestore(next.events,d.savedAt,'پشتیبان PLUS');
}
