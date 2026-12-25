'use strict';
function auditSample(mode){
 const {s,copy,fx,property}=Trial.files(mode==='three'?'complex':['advanced','partner','incoming'].includes(mode)?'advanced':'clean');
 for(const book of [s,copy]){
  book.cats={income:[],expense:[]};book.schemaVersion=2;
  if(mode==='gap')while(book.tx.length<797){
   const i=book.tx.length;
   book.tx.push({id:'ex'+i,tp:'expense',y:1405,m:8,day:1+i%6,accId:'bank',a:1000+i});
  }
 }
 property.state.schemaVersion=1;
 if(mode==='partner'){
   const receipt=property.state.payments[0],partner=receipt.ownership.partner;
   const {y,m,d}=receipt.date,amount=1500000;
   property.state.settlements=[{id:'p1',amount,dir:'out',partner,year:y,date:receipt.date}];
   const debit={tp:'expense',accId:'bank',day:d,y,m,a:amount};
   s.tx.push({...debit,id:'shop',dsc:'خرید روزانه'},{...debit,id:'pay',dsc:'تسویه با شریک'});
 }
 if(mode==='incoming'){
   const p=property.state,receipt=p.payments[0],partner=receipt.ownership.partner;
   const {y,m,d}=receipt.date;
   p.properties[0].collector='partner';
   for(const r of p.payments){r.ownership.collector='partner';delete r.bankId}
   p.settlements=[{id:'p1',amount:1500000,dir:'in',partner,year:y,date:receipt.date}];
   s.tx=s.tx.filter(t=>t.home?.kind!=='rent');
   const credit={tp:'income',day:d,y,m,dsc:'واریز شریک'};
   s.tx.push({...credit,id:'first',a:1000000,accId:'bank'},{...credit,id:'second',a:500000,accId:'save'});
 }
 if(mode==='gap')copy.tx.push({id:'ex797',tp:'expense',y:1405,m:8,day:7,accId:'bank',a:250000,dsc:'خرید نمونه'});
 const list=mode==='gap'?[s,copy]:[s,fx,property];
 return list.map((o,i)=>new File([JSON.stringify(o)],['دفتر نمونه',mode==='gap'?'پشتیبان نمونه':'صرافی نمونه','املاک نمونه'][i]+'.json',{type:'application/json'}));
}
function intakePage(){
 if(hidden)return show('بررسی فایل‌های قبلی','<p>برای مقایسهٔ مبالغ، ابتدا نمایش ارقام را روشن کنید.</p>'+link('close','بستن','secondary full mt'));
 show('بررسی فایل‌های قبلی','<div id="intake"><p class="rt">نسخهٔ ۲۱٫۸ · پشتیبان یک یا چند برنامه را انتخاب کنید. اگر رسیدها به بانک وصل‌اند، فایل سرمایه را هم اضافه کنید. برای مقایسه، دو نسخهٔ سرمایه را با هم انتخاب کنید.</p>'+
 '<input hidden type="file" id="auditPick" accept=".json,application/json" multiple>'+
 actionBtn('auditChoose','انتخاب فایل‌های پشتیبان','primary')+
 '<div id="auditFiles"></div><p class="neg" id="auditIssue" role="alert"></p>'+
 '<div id="auditResult" aria-live="polite"></div>'+
 '<div id="auditExamples"><h3 class="mt">نمونه‌های آماده برای آشنایی با انتقال</h3>'+actionBtn('auditPartner','نمونه: تسویهٔ شریک با بانک')+actionBtn('auditIncoming','نمونه: دریافت از شریک')+actionBtn('auditGap','نمونه: مقایسهٔ دو نسخه پشتیبان')+actionBtn('auditThree','نمونه: تطبیق هر سه برنامه')+actionBtn('auditAdvanced','نمونه: پروندهٔ جامع املاک، ارز و وام')+'</div>'+
 '<p class="rt mt">فقط خواندن روی همین دستگاه. این ابزار فایل و رمز را ارسال یا ذخیره نمی‌کند. با بستن پنجره گزارش پاک می‌شود.</p>'+
 '<details><summary>کدام فایل‌ها را می‌توانم بررسی کنم؟</summary><p class="rt">حداکثر دو فایل سرمایه، یک فایل صرافی و یک فایل املاک با پسوند JSON، هر کدام تا ۳۲ مگابایت. فایل‌های رمزدار با رمز همان پشتیبان باز می‌شوند. نیازی به توکن GitHub نیست. «اول» و «دوم» ترتیب انتخاب‌اند و تازگی فایل را نشان نمی‌دهند.</p></details></div>');
 const panel=$('#intake'),pick=$('#auditPick'),choose=$('#auditChoose'),list=$('#auditFiles'),err=$('#auditIssue'),result=$('#auditResult'),examples=$('#auditExamples');
 let entries=[],busy=false,revision=0;
 const ctrl=new AbortController();
 const active=n=>n===revision&&panel.isConnected&&modal.open&&!studioLocked&&!ctrl.signal.aborted;
 function clear(){
  revision++;busy=false;entries=[];pick.value='';list.replaceChildren();result.replaceChildren();
  choose.disabled=false;choose.hidden=false;examples.hidden=false;err.textContent='';
 }
 const done=()=>{ctrl.abort();clear()};
 modal.addEventListener('close',done,{once:true,signal:ctrl.signal});
 window.addEventListener('pagehide',done,{once:true,signal:ctrl.signal});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&(result.hasChildNodes()||busy)){clear()}else if(document.hidden){for(const x of list.querySelectorAll('input'))x.value=''}
 },{signal:ctrl.signal});
 function draw(){
  err.textContent='';result.replaceChildren();examples.hidden=!!entries.length;choose.hidden=entries.length>=4;
  choose.textContent=entries.length?'افزودن فایل دیگر':'انتخاب فایل‌های پشتیبان';
  list.innerHTML=entries.map((x,i)=>'<div class="auditFile"><div class="between"><b>'+Intake.labels[x.kind]+'</b><button type="button" class="plain" data-remove="'+i+'">حذف از فهرست</button></div><bdi>'+esc(x.name)+'</bdi>'+
  (x.locked?'<label>رمز فایل '+fa(i+1)+'<input type="password" dir="ltr" autocomplete="off" maxlength="512" id="auditKey'+i+'"></label>':'')+'</div>').join('')+
  (entries.length?actionBtn('auditRun','بررسی بدون تغییر اطلاعات','primary'):'');
  if(entries.length)$('#auditRun').onclick=()=>run(false);
  for(const b of list.querySelectorAll('[data-remove]'))b.onclick=()=>{if(!busy){entries.splice(+b.dataset.remove,1);draw()}};
 }
 choose.onclick=()=>{if(!busy)pick.click()};
 pick.onchange=()=>addFiles(Array.from(pick.files),false);
 async function addFiles(files,sample){
  if(!files.length||busy)return;
  const n=++revision;pick.value='';busy=true;choose.disabled=true;
  try{
   Intake.need(files.length+entries.length<=4,'حداکثر چهار فایل قابل بررسی است.');
   const incoming=[];
   for(const file of files){
    const value=await Intake.open(file);
    if(!active(n))return;
    incoming.push({...value,name:file.name});
   }
   const next=entries.concat(incoming);
   for(const k of ['s','f','p'])Intake.need(next.filter(x=>x.kind===k).length<=(k==='s'?2:1),'تعداد فایل‌های '+Intake.labels[k]+' بیشتر از حد مجاز است.');
   entries=next;draw();if(sample){busy=false;await run(true)}
  }catch(e){if(active(n))err.textContent=Intake.safeMsg(e)}
  finally{if(active(n)){busy=false;choose.disabled=false}}
 };
 async function run(sample){
  if(busy)return;
  busy=true;const n=++revision;choose.disabled=true;err.textContent='در حال بررسی…';
  let current=0;
  try{
   const files=[],titles=[];
   for(const [i,x] of entries.entries()){
    current=i+1;
    const input=list.querySelector('#auditKey'+i);
    const decoded=await Intake.decode(x.value,input?.value);
    if(!active(n))return;
    files.push(decoded);if(x.kind==='s')titles.push(x.name);
   }
   current=0;
   const choices=new Map(),now=sample?Trial.dateOf({y:1405,m:8,d:29}):Date.now();
   function renderReview(){
    if(!active(n))return;
    const data=Migration.review(files,now,choices);
    auditResult(result,data,titles,sample);
    if(data.pending)partnerPrompt(result,data.pending,sample,choice=>{
      if(!active(n))return;
      choices.set(data.pending.id,choice);renderReview();
    });
    if(choices.size){
      const back=document.createElement('button');
      back.type='button';back.id='undoMatch';back.className='plain full mt';
      back.textContent='بازبینی تطبیق قبلی';
      back.onclick=()=>{choices.delete([...choices.keys()].at(-1));renderReview()};
      result.querySelector('#auditReset').before(back);
    }
    if(data.plan)$('#openIndependent').onclick=()=>{
     if(!active(n))return;
     try{enterMigration(data,sample,!!data.adjustments)}catch{err.textContent='دفتر مستقل باز نشد. دفتر قبلی تغییری نکرد.'}
    };
    $('#auditReset').onclick=()=>{clear();draw();modal.scrollTop=0};
    result.scrollIntoView({block:'start'});
   }
   renderReview();
   err.textContent='';choose.hidden=true;list.replaceChildren();entries=[];examples.hidden=true;
   modal.scrollTop=0;
  }catch(e){
   if(active(n))err.textContent=(current?'فایل '+fa(current)+' · ':'')+Intake.safeMsg(e);
  }finally{
   for(const input of list.querySelectorAll('input'))input.value='';
   if(active(n)){busy=false;choose.disabled=false}
  }
 }
 for(const [key,mode] of [['#auditIncoming','incoming'],['#auditPartner','partner'],['#auditGap','gap'],['#auditThree','three'],['#auditAdvanced','advanced']])$(key).onclick=()=>{if(!busy)addFiles(auditSample(mode),true)};
}
function partnerPrompt(node,x,sample,accept){
 const form=document.createElement('form');
 form.id='matchPartner';form.className='migrationInfo';
 const multi=x.places.length>1,word=x.incoming?'واریز':'برداشت',balance=x.incoming?'طلب':'بدهی';
 const caption=t=>esc([t.account,t.note,t.category,t.id].filter(Boolean).join(' · '));
 const hasBank=x.options.length||x.partial.length;
 form.innerHTML=(sample?'<small>تمرین با دادهٔ ساختگی</small>':'')+'<h3>تطبیق تسویه با '+esc(x.partner)+'</h3>'+
  row('تاریخ تسویه',fd(x.at,{dateStyle:'short'}))+row('سال اجاره',fa(x.year).replace(/٬/g,''))+
  row('مبلغ تسویه',money(x.amount)+' تومان')+'<small>شناسهٔ املاک <bdi>'+esc(x.id)+'</bdi></small>'+
  (hasBank?'<p class="rt">'+word+' همان روز را با رسید تطبیق دهید. این تسویه '+(x.incoming?'درآمد':'هزینه')+' محسوب نمی‌شود.</p>':'<p class="rt">این تسویه گردش بانکی ایجاد نمی‌کند.</p>')+
  (x.options.length?'<label>'+word+' بانکی<select name="bank"><option value="">انتخاب از روی رسید</option>'+
    x.options.map((t,i)=>'<option value="'+i+'">'+caption(t)+'</option>').join('')+'</select></label><div id="chosenBank" class="rt"></div>':'')+
  (x.partial.length?'<div><b>چند '+word+' برای همین تسویه</b>'+
   x.partial.map((t,i)=>'<label class="checkLine"><input type="checkbox" name="leg" value="'+i+'"><span>'+money(t.amount)+' · '+caption(t)+'</span></label>').join('')+
   '<div id="legTotal" role="status"></div>'+(multi?'<small>ردیف‌ها به ترتیب نمایش بین ملک‌های زیر تقسیم می‌شوند.</small>':'')+'</div>':'')+
  (multi?'<p>سهم تسویهٔ هر ملک را به تومان وارد کنید. برای ملک بدون سهم، کادر را خالی بگذارید.</p>'+
   x.places.map((p,i)=>number('part'+i,esc(p.name)+' · '+balance+' '+money(p.due))).join('')+'<div id="remainingParts" role="status"></div>':
   row('ملک',esc(x.places[0].name))+row(balance+' سال تا این روز',money(x.places[0].due)))+
  '<p id="matchIssue" class="neg" role="alert"></p><button class="primary full mt">تأیید تطبیق و ادامه</button>';
 node.prepend(form);
 const bank=form.elements.bank,warning=form.querySelector('#matchIssue');
 const boxes=[...form.querySelectorAll('input[name=leg]')];
 const legs=()=>boxes.filter(b=>b.checked).map(b=>x.partial[Number(b.value)]);
 const total=()=>legs().reduce((n,t)=>Book.cashAdd(n,t.amount),0);
 function refresh(){
   if(boxes.length)form.querySelector('#legTotal').textContent='جمع انتخابی '+money(total())+' از '+money(x.amount)+' تومان';
 }
 for(const box of boxes)box.onchange=()=>{
   if(box.checked&&bank){bank.value='';form.querySelector('#chosenBank').textContent=''}
   refresh();
 };
 refresh();
 if(bank)bank.onchange=()=>{
   if(bank.value!=='')for(const box of boxes)box.checked=false;
   refresh();
   const t=bank.value===''?null:x.options[Number(bank.value)];
   form.querySelector('#chosenBank').textContent=t?[t.account,t.note,t.category,t.id].filter(Boolean).join(' · '):'';
 };
 function parts(){
   return x.places.map(({pid,due},i)=>{
    const amount=multi?parse(form.elements['part'+i].value.trim()||'0'):x.amount;
    if(amount>due)throw Error('مبلغ واردشده از ماندهٔ ملک بیشتر است.');
    return {pid,amount};
   }).filter(v=>v.amount);
 }
 function check(){
   warning.textContent='';
   const selected=parts(),rest=selected.reduce((n,t)=>Book.cashAdd(n,-t.amount),x.amount);
   if(multi)form.querySelector('#remainingParts').textContent=rest<0?'مازاد '+money(-rest):rest?'مانده برای تقسیم '+money(rest):'جمع سهم‌ها با مبلغ تسویه برابر است.';
   return {selected,rest};
 }
 if(multi){
   form.oninput=()=>{try{check()}catch(e){form.querySelector('#remainingParts').textContent='';warning.textContent=e.message}};
   check();
 }
 form.onsubmit=event=>{
   event.preventDefault();
   try{
    const banks=legs().map(t=>t.id);
    if(banks.length&&total()!==x.amount)throw Error('جمع ردیف‌های بانکی باید با مبلغ تسویه برابر باشد.');
    if(hasBank&&!banks.length&&!bank?.value)throw Error(word+' مربوط به تسویه را انتخاب کنید.');
    const {selected,rest}=check();
    if(rest)throw Error('جمع سهم‌ها باید با مبلغ تسویه برابر باشد.');
    accept({parts:selected,...(banks.length?{banks}:bank?{bank:x.options[Number(bank.value)].id}:{})});
   }catch(e){warning.textContent=e.message}
 };
}
function auditResult(node,data,titles,sample){
 const r=data.report;
 const d=r.comparison,errors=r.links.issues.length+r.finance.reduce((n,f)=>n+f.issues.length,0);
 const issue=errors||d&&!d.match||!data.plan;
 const sections=[];
 const text=t=>'<div class="auditEntry">'+esc(t.kind)+' · '+money(t.amount)+' تومان'+
  '<div class="rt">'+esc(t.account)+' · <bdi dir="ltr">'+esc(t.date||'تاریخ نامشخص')+'</bdi>'+(t.note?' · '+esc(t.note):'')+'</div><small>شناسهٔ ثبت <bdi>'+esc(t.id)+'</bdi></small></div>';
 const problem=x=>'<div class="trialDetail">'+esc(x.msg)+(x.t?text(x.t):'')+(x.other?text(x.other):'')+'</div>';
 function pages(items,render){
  if(!items.length)return '';
  const n=sections.push({items,render})-1;
  return '<div class="auditList" data-page="'+n+'"></div>';
 }
 const status=d&&!d.match?(d.rows.length?fa(d.rows.length)+' تراکنش نیاز به بررسی دارد':'محتوای تراکنش‌ها برابر است. فایل‌ها تفاوت دارند'):errors?'موارد نیازمند بررسی':d?'دو نسخهٔ سرمایه برابرند':'بررسی اولیه انجام شد';
 let html=precisionSummary(data.adjustments,false,data.reviewLabels)+'<div class="trialResult '+(issue?'trialReview':'trialOk')+'"><b>'+I(issue?'search':'check',21)+(data.adjustments&&data.plan?'بررسی با مبلغ پیشنهادی انجام شد':status)+'</b>'+(sample?'نمونهٔ ساختگی · ':'')+'هیچ اطلاعاتی وارد دفتر نشد.</div>';
 if((!d||d.match)&&!data.pending)html+=migrationSummary(data);
 if(d){
  const count=n=>fa(d.rows.filter(x=>x.side===n).length);
  html+='<div class="preview">'+titles.map((v,i)=>row('فایل '+(i?'دوم':'اول')+' · <bdi>'+esc(v)+'</bdi>',fa(r.finance[i].count)+' تراکنش')).join('')+
   row('فقط در اول',count(1))+row('فقط در دوم',count(2))+row('با محتوای متفاوت',count(0))+'</div>'+
   (d.other.length?'<p class="rt">تفاوت‌های دیگر در '+d.other.map(esc).join('، ')+'</p>':'')+
   (d.reordered?'<p class="rt">ترتیب ثبت‌ها تفاوت دارد.</p>':'')+
   pages(d.rows,x=>'<div class="trialDetail"><b>'+(x.side===1?'فقط در فایل اول':x.side===2?'فقط در فایل دوم':'تغییر در '+x.fields.map(esc).join('، '))+'</b>'+
    (x.a?(x.side?'':'<p>اول</p>')+text(x.a):'')+(x.b?(x.side?'':'<p>دوم</p>')+text(x.b):'')+'</div>')+
   (!d.match?'<p class="rt mt">هر دو فایل را نگه دارید. ردیف متفاوت را با رسید اصلی بررسی کنید. هیچ نسخه‌ای برای تطبیق با بخش‌های دیگر انتخاب نشد.</p>':'<p class="rt">زمان ذخیره و شمارهٔ بازبینی در مقایسه لحاظ نمی‌شوند.</p>');
 }
 for(const [i,f] of r.finance.entries()){
  html+='<details '+(!d?'open':'')+'><summary>سرمایه'+(d?(i?' · دوم':' · اول'):'')+' · '+fa(f.count)+' تراکنش'+(f.issues.length?' · '+fa(f.issues.length)+' هشدار':'')+'</summary>'+
   (f.rialCount&&!data.adjustments?row('مبالغ با دقت ریال، بدون گرد کردن',fa(f.rialCount)+' ردیف'):'')+
   (f.covered?row('عملیات پس از تطبیق',fa(f.operations))+row('انتقال داخلی دوطرفه',fa(f.transfers)):'<p class="neg">تطبیق همهٔ حساب‌ها ممکن نشد. حساب‌ها و دو طرف انتقال را بررسی کنید.</p>')+
   pages(f.issues,problem)+'<details><summary>ماندهٔ حساب‌ها به تومان</summary><p class="rt">'+(data.adjustments?'این مانده‌ها با مبلغ پیشنهادی محاسبه شده‌اند.':'ماندهٔ مبدأ از ردیف‌های فایل و ماندهٔ بازسازی از عملیات تطبیق‌یافته محاسبه شده است.')+'</p>'+
   pages(f.balances,b=>'<div class="trialDetail"><b>'+esc(b.name)+'</b>'+row(data.adjustments?'کپی موقت':'مبدأ',money(b.before))+row('بازسازی',money(b.after))+'</div>')+'</details></details>';
 }
 if(r.fx!=null||r.properties!=null){
  html+='<h3 class="mt">رسیدهای مرتبط با بانک</h3>';
  if(r.fx!=null)html+=row('معامله‌های صرافی',fa(r.fx))+(r.joined?row('پرداخت‌های تطبیق‌یافته',fa(r.links.matched.fx)):'');
  if(r.properties!=null)html+=row('ملک‌ها',fa(r.properties))+row('دریافت‌های اجاره',fa(r.rents))+(r.joined?row('رسیدهای ملک تطبیق‌یافته',fa(r.links.matched.property)):'');
  if(!r.joined&&r.finance.length&&(!d||d.match))html+='<p class="rt">تا بررسی ردیف‌های ناقص سرمایه، تطبیق رسیدها متوقف است.</p>';
  if(!r.finance.length)html+='<p class="rt">برای تطبیق رسیدها، فایل سرمایه را هم انتخاب کنید.</p>';
  html+=pages(r.links.issues,problem);
 }
 if(d&&!d.match)html+=migrationSummary(data);
 html+=actionBtn('auditReset','پاک کردن گزارش و بررسی دوباره');
 node.innerHTML=html;
 for(const el of node.querySelectorAll('[data-page]')){
  const {items,render}=sections[+el.dataset.page];let start=0;
  function showPage(){
   el.innerHTML=items.slice(start,start+12).map(render).join('')+(items.length>12?'<div class="between"><button type="button" class="plain" '+(!start?'disabled':'')+'>قبلی</button><small>'+fa(start+1)+' تا '+fa(Math.min(start+12,items.length))+' از '+fa(items.length)+'</small><button type="button" class="plain" '+(start+12>=items.length?'disabled':'')+'>بعدی</button></div>':'');
   el.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{start+=i?12:-12;showPage();el.scrollIntoView({block:'start'})});
  }
  showPage();
 }
}
