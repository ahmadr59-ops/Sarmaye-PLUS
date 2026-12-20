'use strict';
function trialSummary(extra){
 const card=(icon,title,sub,content)=>'<details class="proof"><summary><span class="right">'+badge(icon)+'<span>'+title+'<small>'+sub+'</small></span></span>'+I('next',16)+'</summary><div class="proofBody">'+content+'</div></details>';
 const due=(d)=>d?row('نخستین سررسید باز',fd(d.at))+row('ماندهٔ آن سررسید',money(d.left)):row('وضعیت','تسویه شده');
 return extra.loans.map(l=>card('finance','اقساط وام',fa(l.count)+' قسط باز · '+money(l.left)+' تومان',
   row('جمع پرداخت‌ها',money(l.paid))+
   (l.interest===null?'<p class="rt">سهم اصل و سود پرداخت‌های گذشته مشخص نیست. فقط ماندهٔ تأییدشدهٔ بانک از دارایی کسر شد.</p>':
   row('بازپرداخت اصل',money(l.principal))+row('سود پرداختی',money(l.interest)))+
   row('ماندهٔ اصل وام',money(l.remaining))+due(l.next)+
   (l.paidBefore?row('اقساط پیش از این دفتر',fa(l.paidBefore)):'')+
   '<p class="rt">پرداخت‌های مربوط به هر قسط از حساب فقط یک بار کسر شده‌اند.</p>')).join('')+
 extra.stages.map(t=>{
   const title=(t.buy?'خرید ':'فروش ')+money(t.qty)+' '+names[t.currency];
   const timeline=[...t.parts.map(p=>({at:p.at,text:row((t.buy?'پرداخت':'دریافت')+' · '+fd(p.at),money(p.amount))})),{at:t.at,text:row('تحویل ارز · '+fd(t.at),money(t.qty)+' واحد')}].sort((a,b)=>a.at-b.at);
   return card('exchange',title,fa(t.parts.length)+' مرحله · '+money(t.amount)+' تومان',
     timeline.map(x=>x.text).join('')+row('ماندهٔ تسویه',money(t.balance))+'<p class="rt">اثر بانکی هر مرحله در تاریخ خودش ثبت شده است. موجودی ارز فقط روز تحویل تغییر می‌کند.</p>');
 }).join('')+
 extra.leases.map(l=>card('property','تمدید اجاره',fa(l.periods.length)+' دوره · اجارهٔ ماهانه '+money(l.last.rent)+' تومان',
    l.periods.map(p=>'<div class="trialDetail"><b>از '+fd(p.at,{year:'numeric',month:'long',day:'numeric'})+'</b>'+row('اجارهٔ ماهانه',money(p.rent))+row('ودیعهٔ توافق‌شده',money(p.deposit))+'</div>').join('')+
    row('ودیعهٔ نزد شما',money(l.held))+row('اجارهٔ سررسیدشدهٔ وصول‌نشده',money(l.overdue))+row('پیش‌دریافت اجاره',money(l.advance))+due(l.next))).join('');
}
function trialPage(){
 const examples={complex:'هر سه بخش با هم',loans:'قسط ناقص و تفکیک سود',simple:'وام با ماندهٔ تأییدشدهٔ بانک',stages:'پرداخت چندمرحله‌ای ارز',renewed:'تمدید با افزایش ودیعه',clean:'ثبت‌های ساده'};
 const issues={badAllocation:'مغایرت برداشت و قسط',unverified:'ماندهٔ تأییدنشدهٔ وام',shortPay:'تسویهٔ ناقص معامله',overlap:'هم‌پوشانی قراردادها',extra:'یک تراکنش بیشتر در پشتیبان',changed:'تعداد برابر با مبلغ متفاوت',duplicate:'یک رسید برای دو اجاره',pending:'خرید ارز در انتظار تحویل',value:'اختلاف ارزش ارز',partner:'ودیعه نزد شریک'};
 const options=(label,list)=>'<optgroup label="'+label+'">'+Object.entries(list).map(([id,title])=>'<option value="'+id+'">'+title+'</option>').join('')+'</optgroup>';
 show('آزمون انتقال سوابق','<p class="rt hint">این آزمون با اطلاعات ساختگی انجام می‌شود. هیچ تغییری در دفتر شما ایجاد نمی‌کند.</p>'+
 '<label>نمونهٔ آزمایش<select id="trialCase">'+options('تطبیق سوابق',examples)+options('موارد نیازمند بررسی',issues)+'</select></label>'+
 '<section id="trialResult" aria-live="polite"></section>');
 const selector=$('#trialCase');
 function runTrial(){
   const input=Trial.files(selector.value),result=Trial.run(input),pass=!result.issues.length;
   const summary='<div class="trialResult '+(pass?'trialOk':'trialReview')+'"><b>'+I(pass?'check':'search',20)+(pass?'مانده‌های نمونه برابرند':'نیاز به بررسی')+'</b><p>'+
    (pass?fa(result.checks.length)+' مقایسه انجام شد. اختلافی پیدا نشد.':result.issues.map(esc).join(' '))+'</p></div>';
   let body='';
   if(result.diff&&!result.diff.identical){
     const d=result.diff;
     body='<div class="preview">'+row('ثبت‌های دستگاه',fa(input.s.tx.length))+row('ثبت‌های پشتیبان',fa(input.copy.tx.length))+row('فقط در دستگاه',fa(d.onlyHere))+row('فقط در پشتیبان',fa(d.onlyFile))+row('محتوای متفاوت',fa(d.changed))+'</div>';
     for(const t of input.copy.tx){
       const original=input.s.tx.find(b=>b.id===t.id);
       if(original?.a===t.a)continue;
       body+='<div class="trialDetail"><b>'+types[t.tp]+' · '+fd(Trial.dateOf({y:t.y,m:t.m,d:t.day}))+'</b>'+row('دستگاه',original?money(original.a)+' تومان':'ثبت نشده')+row('پشتیبان',money(t.a)+' تومان')+'</div>';
     }
   }
   if(result.checks){
     body+='<div class="preview">'+row('خالص دارایی نمونه',money(result.net)+' تومان')+'<p class="rt">مبالغ به تومان، تا ۷ آذر ۱۴۰۵</p></div>'+(pass?trialSummary(result.extra):'')+
       '<details '+(pass?'':'open')+'><summary>مقایسهٔ مانده‌ها</summary><p class="rt">مبالغ به تومان و موجودی ارز به واحد ارز است.</p>'+
       result.checks.map(c=>'<div class="trialDetail">'+row(esc(c.label),'<span class="'+(c.ok?'pos':'neg')+'">'+(c.ok?'برابر':'متفاوت')+'</span>')+
         '<div class="rt">مبدأ '+money(c.before)+' · بازسازی '+money(c.after)+'</div></div>').join('')+'</details>';
   }
   if(pass){
     const lease=result.events.find(e=>e.kind==='lease');
     const due=lease.periods[0].dues[0].at;
     body+='<details><summary>چه چیزهایی یک‌بار ثبت شدند؟</summary><div class="rt">'+[...new Set(result.matched)].map(esc).join('، ')+
       '</div><p class="rt">هر دو طرف انتقال داخلی به یک جابه‌جایی تبدیل شدند. برای خرید یوان هم رسید صرافی با برداشت بانکی تطبیق داده شد.</p>'+
       '<p class="rt">شروع قرارداد '+fd(lease.at)+' و نخستین سررسید اجاره '+fd(due)+' است.</p></details>';
   }
   $('#trialResult').innerHTML=summary+body+'<p class="rt mt">این بررسی به فایل‌ها و پشتیبان‌های واقعی دسترسی ندارد.</p>';
 }
 selector.onchange=runTrial;runTrial();
}
