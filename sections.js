'use strict';
// Navigation and presentation only. The ledger, entries and balances remain owned by Book.
const Sections=(()=>{
 Object.assign(icons,{
  settings:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  privacy:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6Z M9 13h6v4H9z M10 13v-2a2 2 0 0 1 4 0v2'
 });
 const groups=[
  ['finance','finance','حساب‌های بانکی و نقد','حساب سرمایه گذاری بانک موجودی کارت'],
  ['loans','loan','قراردادها و سررسیدها','قسط وام تسهیلات بدهی جدول اقساط پرداخت معوق'],
  ['exchange','exchange','ارز و معاملات','دلار ارز نرخ خرید فروش'],
  ['property','property','قرارداد و مستأجر','ملک اجاره چک ودیعه'],
  ['budgets','budget','هزینه و دسته‌بندی','بودجه تراکنش تکراری'],
  ['reports','chart','کارنامه و نقدینگی','تحلیل عملکرد گزارش']
 ];
 const actions=[
  ['form:loan','loan','وام جدید','وام قسط اقساط تسهیلات ثبت قرارداد افزودن'],
  ['pickLoan','calendar','ثبت پرداخت قسط','وام اقساط'],
  ['loanSchedule','list','جدول و سوابق اقساط','قسط وام'],
  ['lateLoans','loan','وام‌های معوق','قسط اقساط سررسید معوقات عقب افتاده عقبافتاده'],
  ['form:newAccount','finance','حساب جدید','بانک افتتاح'],
  ['form:expense','expense','ثبت هزینه','خرج'],
  ['form:income','income','ثبت درآمد','واریز'],
  ['form:transfer','transfer','ثبت انتقال','کارمزد جابجایی پول جابه‌جایی وجه'],
  ['sms','sms','صندوق پیامک','بانک'],
  ['list:home','search','جست‌وجو در سوابق','تاریخچه'],
  ['page:transactions','list','تراکنش‌ها','گردش حساب'],
  ['chequesView','list','چک‌های اجاره','وصول ملک املاک'],
  ['tenants','property','مستأجران و یادآورها','املاک ملک اجاره'],
  ['form:rent','rent','ثبت دریافت اجاره','ملک املاک'],
  ['form:newPlace','property','ملک جدید','املاک'],
  ['openDeals','exchange','معاملات باز','معامله ارز صرافی'],
  ['market','rate','تابلوی بازار','قیمت نرخ دلار یورو طلا ارز صرافی'],
  ['rateHistory','rate','تاریخچهٔ نرخ ارز','بازار قیمت مبنا دلار صرافی'],
  ['liquidity','rate','برنامهٔ نقدینگی','گزارش'],
  ['allocation244','finance','ترکیب دارایی‌ها','گزارش سهم املاک حساب'],
  ['period244','rate','تغییرات دوره','گزارش نمودار'],
  ['displayOptions','settings','چیدمان خانه و نمایش','تنظیمات دقت اعشار اندازه نوشته فونت'],
  ['report','chart','کارنامه مالی','گزارش عملکرد'],
  ['propReport','property','گزارش املاک','ملک اجاره بازده ودیعه'],
  ['fxReport','exchange','گزارش صرافی','تحلیل ارز'],
  ['categories','list','دسته‌بندی‌ها','بودجه'],
  ['recurring','calendar','تراکنش‌های تکراری','بودجه'],
  ['notifications','calendar','مرکز اعلان‌ها','هشدار'],
  ['balAudit','check','تطبیق مانده با بانک','حساب'],
  ['stmtImport','import','ورود صورت‌حساب','بانک'],
  ['csvExport:unified','import','خروجی اکسل','csv'],
  ['page:more','settings','تنظیمات','پوسته مدیریت دفتر'],
  ['privacy','hidden','حریم خصوصی','مخفی مبالغ'],
  ['alertOptions','bell243','تنظیمات اعلان‌ها','مجوز اعلان مرورگر'],
  ['nameBook','settings','نام نمایشی دفتر','تغییر نام دفتر'],
  ['backups','backup','پشتیبان و بازیابی','فایل بکاپ بک آپ backup ابری github firebase'],
  ['offline','device','نصب و کار آفلاین','به روزرسانی'],
  ['security','lock','قفل و ورود سریع','رمز']
 ];
 let curtain=false,filter='active';
 function status(){
  const s=all.state,loans=Object.values(s.loans),now=Book.localDay();
  const late=loans.reduce((sum,l)=>sum+Finance.loanStats(l,s.loanMeta?.[l.id],now).overdueCount,0);
  const active=loans.filter(l=>Book.period(l,now).left).length;
  const count=Object.keys(accounts).filter(a=>!s.archivedAccounts?.[a]&&!s.mergedAccounts?.[a]).length;
  const deals=Object.values(s.orders).filter(o=>!o.delivered||o.paid!==o.total).length;
  const rents=Object.values(s.leases).filter(l=>Book.period(l,now).arrears>0).length;
  return {late,rents,finance:count?fa(count)+' حساب فعال':'افزودن حساب',
   loans:late?fa(late)+' قسط معوق':active?fa(active)+' وام فعال':loans.length?'همه تسویه شده‌اند':'افزودن وام',
   exchange:deals?fa(deals)+' معاملهٔ باز':'نرخ و معاملات',
   property:rents?fa(rents)+' اجارهٔ معوق':fa(Object.keys(places).length)+' ملک'};
 }
 function hub(){
  const info=hidden?{}:status();
  return '<section class="hub24"><label class="find24">'+I('search')+'<input type="search" aria-label="جست‌وجوی امکانات" placeholder="جست‌وجوی امکانات، مثلاً قسط" autocomplete="off" id="findArea"></label>'+
   '<div id="matches24" hidden></div><div class="tiles24">'+groups.map(([id,ic,hint])=>{
    const alert=id==='loans'&&info.late||id==='property'&&info.rents;
    return link('page:'+id,'<span class="art24">'+I(ic,28)+'</span><b>'+pages[id]+'</b><small class="'+(alert?'neg':'')+'">'+(info[id]||hint)+'</small>','tile24 '+id);
   }).join('')+'</div><div class="panel hubActions"><h2>دسترسی سریع</h2>'+menuLinks([['pickLoan','calendar','ثبت پرداخت قسط'],['notifications','bell243','مرکز اعلان‌ها']])+'</div></section>';
 }
 const norm=s=>s.toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[آأإ]/g,'ا').replace(/[\s\u200c\u064b-\u065f]/g,'');
 // Keep search text out of URLs, history state and persistent storage.
 const searches=new Map();
 let seq=0,fromHub=0,fromTransactions=null;
 function clearSearch(){searches.clear();fromHub=0;fromTransactions=null}
 function remember(){
  const input=$('#findArea')||$('#loanFind241');
  const state={section:page,y:scrollY};
  const tx=page==='transactions'&&!hidden&&!curtain?$('#txPage')?.captureFilters?.():null;
  if(tx||input&&!hidden&&!curtain&&(input.value||page==='loans')){
   state.view=++seq;
   searches.set(seq,{q:input?.value,filter,key,tx});
   if(searches.size>24)searches.delete(searches.keys().next().value);
  }
  if(tx)fromTransactions=state;
  return state;
 }
 function restore(state){
  const item=searches.get(state?.view);
  if(!item||item.key!==key||hidden||curtain)return;
  if(item.tx)return $('#txPage')?.restoreFilters?.(item.tx);
  const input=$('#findArea')||$('#loanFind241');
  if(!input)return;
  if(page==='loans')filter=item.filter;
  input.value=item.q;input.oninput();
 }
 function bindHub(){
  const input=$('#findArea'),box=$('#matches24');

  const catalog=groups.map(([id,ic,h,keys])=>['page:'+id,ic,pages[id],h+' '+keys]).concat(actions);
  const records=hidden?[]:[
   ['وام‌های دفتر',Object.values(all.state.loans).map(l=>['loanDetail:'+l.id,'loan',l.name,all.state.loanMeta?.[l.id]?.lender||''])],
   ['حساب‌ها',Object.keys(accounts).map(id=>['account:'+id,'finance',all.state.accounts[id],'حساب'])],
   ['املاک',Object.entries(all.state.places).map(([id,name])=>['place:'+id,'property',name,'ملک'])],
   ['ارزها',Object.entries(names).map(([id,name])=>['currency:'+id,'exchange',name,id+' ارز'])]
  ];
  input.oninput=()=>{
   const words=input.value.trim().split(/\s+/).map(norm).map(w=>w.replace(/^(وام|قسط|حساب|ملک|گزارش|چک)ها(?:ی)?$/,'$1')).filter(Boolean);
   box.hidden=!words.length;
   $('.tiles24').hidden=$('.hubActions').hidden=!!words.length;
   if(!words.length){box.replaceChildren();return}
   const match=([a,ic,t,k])=>words.every(w=>norm(t+' '+k).includes(w));
   const matches=catalog.filter(entry=>{
    const a=entry[0];
    if(a==='nameBook'&&(migrationSession||!blank||record.transfer?.sample||hidden))return false;
    return !(migrationSession&&['offline','security','backups','displayOptions'].includes(a))&&match(entry);
   });
   let total=0,body='';
   for(const [title,entries] of [['امکانات',matches],...records]){
    const results=entries===matches?matches:entries.filter(match);
    if(!results.length)continue;
    total+=results.length;
    const links=results.map(([a,ic,t])=>[a,ic,esc(t)]);
    body+='<h3 class="mt">'+title+'</h3>'+menuLinks(links.slice(0,8))+
     (links.length>8?'<details><summary>'+fa(links.length-8)+' نتیجهٔ دیگر</summary>'+menuLinks(links.slice(8))+'</details>':'');
   }
   box.innerHTML='<section class="panel"><div role="status">'+(total?fa(total)+' نتیجه':'موردی پیدا نشد. نام کوتاه‌تری را امتحان کنید.')+'</div>'+body+'</section>';
  };
 }
 function pickLoan(schedule=false){
  if(hidden)return toast('ابتدا نمایش ارقام را فعال کنید.');
  const loans=Object.values(all.state.loans).filter(l=>schedule||Book.period(l).left);
  const items=loans.map(l=>{
   const due=Book.period(l);
   return link((schedule?'loanDetail:':'form:payment:')+l.id,'<span>'+esc(l.name)+'</span><small>'+(due.next?stamp(due.next):'تسویه‌شده')+'</small>','between block');
  }).join('');
  show(schedule?'جدول و سوابق اقساط':'انتخاب وام برای ثبت قسط',items||'<p class="rt">وامی برای این عملیات وجود ندارد.</p>'+link('form:loan','وام جدید','primary full mt'));
 }
 function privacyBar(){
  return '<div class="privacyBar241"><span>مبالغ پنهان‌اند</span>'+link('curtain',I('privacy',18)+'پوشاندن کل صفحه','plain')+'</div>';
 }
 function bindEye(){
  const eye=$('#tools [data-do=eye]');if(!eye)return;
  eye.setAttribute('aria-description','برای گزینه‌های حریم خصوصی نگه دارید یا کلید پایین را بزنید.');
  let timer;
  const cancel=()=>clearTimeout(timer);
  eye.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   cancel();
   timer=setTimeout(()=>{if(eye.isConnected&&!studioLocked&&!writing&&!modal.open)privacy()},550);
  };
  eye.onpointercancel=eye.onpointerleave=eye.onpointerup=cancel;
  eye.oncontextmenu=e=>e.preventDefault();
  eye.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();privacy()}};
 }
 function privacy(){
  show('حریم خصوصی','<p class="rt">با لمس چشم مبلغ‌ها را پنهان کنید. برای انتخاب حالت، چشم را نگه دارید. نمایش دوباره رمز نمی‌خواهد. برای جلوگیری از دسترسی، دفتر را قفل کنید.</p>'+
   '<div class="privacyOptions241">'+[['full','نمایش کامل'],['mask','فقط پنهان کردن مبالغ']].map(([value,label])=>
    '<button type="button" class="secondary full" data-do="visibility:'+value+'" aria-pressed="'+(hidden===(value==='mask'))+'">'+label+'</button>').join('')+
   '<button type="button" class="primary full" data-do="curtain">پوشاندن کل صفحه</button></div>');
 }
 function coverView(){
  $('.asideFoot').textContent='';
  $('#title').textContent=pages[page];$('#date').textContent='حریم خصوصی';
  $('#tools').innerHTML=icon('curtain','eye','نمایش دوبارهٔ دفتر');
  $('#notice').textContent='';
  $('#view').innerHTML='<section class="panel privacy24">'+I('privacy',44)+'<h2>اطلاعات دفتر پوشانده شد</h2><p class="rt">نام‌ها، مانده‌ها و سوابق تا خروج از این حالت نمایش داده نمی‌شوند. این حالت جای قفل دفتر را نمی‌گیرد.</p>'+link('curtain','نمایش دوبارهٔ دفتر','secondary full mt')+'</section>';
 }
 function toggle(){
  if(modal.open)modal.close();
  clearSearch();curtain=!curtain;
  $('.brand').hidden=curtain;
  render();window.scrollTo(0,0);
  $('#tools button')?.focus({preventScroll:true});
 }
 function deals(){
  show('معاملات باز',orderPanel()||'<p class="rt">معاملهٔ بازی برای تحویل یا تسویه ندارید.</p>'+link('page:exchange','ورود به صرافی','secondary full mt'));
 }
 // History entries hold only stable section keys. Browser history never contains a record ID or a name.

 function navigate(to,back=false,viaPath=false){
  if(!Object.hasOwn(pages,to))return;
  if(modal.open)modal.close();
  if(page==='transactions'&&(back||page===to))remember();
  if(!back&&to!==page){
   try{
    const current=remember();
    if(page==='hub')fromHub=current;
    history.replaceState(current,'');
    history.pushState({section:to},'');
   }catch{}
  }
  if(to==='loans'&&page!==to)filter='active';
  page=to;render();window.scrollTo(0,0);
  if(!back&&to==='transactions'&&fromTransactions&&searches.has(fromTransactions.view)){
   restore(fromTransactions);window.scrollTo(0,fromTransactions.y);
  }
  if(viaPath&&to==='hub'&&fromHub){restore(fromHub);window.scrollTo(0,fromHub.y)}
  $('#title').tabIndex=-1;$('#title').focus({preventScroll:true});
 }
 function detail(title,html,kind){
  // Only direct list navigation adds a Back entry. A form confirmation replaces an existing dialog.
  const first=!modal.open;
  show(title,html);
  modal.classList.add('record24');
  const btn=$('.dialogHead [data-do=close]');
  btn.innerHTML=I('next',20)+' بازگشت';btn.className='plain return24';btn.setAttribute('aria-label','بازگشت به '+kind);
  if(first&&!history.state?.detail24){
   try{history.replaceState({section:page,y:scrollY},'');history.pushState({section:page,detail24:true},'')}catch{}
  }
 }
 modal.addEventListener('close',()=>{
  if(modal.open)return;
  modal.classList.remove('record24');
  if(history.state?.detail24&&!studioLocked)history.back();
 });
 window.addEventListener('popstate',e=>{
  if(studioLocked||writing||!e.state?.section)return;
  if(modal.open&&Settings245.interceptBack())return;
  if(modal.open){modal.close();if(page===e.state.section)return}
  if(page!==e.state.section){navigate(e.state.section,true);restore(e.state)}
  if(e.state.y!=null)window.scrollTo(0,e.state.y);
 });
 function filterLoans(key){
  filter=key;
  const list=$('#loans');if(!list)return;
  const term=norm($('#loanFind241')?.value||'');
  const totals={all:0,active:0,late:0,closed:0};
  for(const row of list.querySelectorAll('.loanRow')){
   const state=row.dataset.state;
   const match=!term||norm(row.querySelector('.loanCardTop b').textContent+' '+row.dataset.lender).includes(term);
   if(match){
    totals.all++;totals[state]++;
    if(state==='late')totals.active++;
   }
   row.hidden=!(match&&(key==='all'||key===state||key==='active'&&state==='late'));
  }
  list.querySelectorAll('[data-filter24]').forEach(b=>{
   const k=b.dataset.filter24;
   b.setAttribute('aria-pressed',String(b.dataset.filter24===key));
   b.querySelector('span').textContent=fa(totals[k]);
  });
  const result=$('#loanCount241');
  if(!result)return;
  const label={all:'',active:' فعال',late:' دارای قسط معوق',closed:' تسویه‌شده'}[key];
  result.textContent=totals[key]?fa(totals[key])+' وام'+label:'وامی با این مشخصات پیدا نشد.';
  $('#emptyLoan24').hidden=!!totals[key];
 }
 function mountLoans(){
  if(!$('#loans'))return;
  if(!Object.values(all.state.loans).some(l=>Book.period(l).left)&&filter==='active')filter='all';
  const input=$('#loanFind241');
  if(input)input.oninput=()=>filterLoans(filter);
  filterLoans(filter);
  $('#loans').querySelectorAll('[data-filter24]').forEach(b=>b.onclick=()=>filterLoans(b.dataset.filter24));
 }
 return {hub,bindHub,bindEye,pickLoan,privacy,privacyBar,clearSearch,coverView,toggle,deals,navigate,detail,mountLoans,filterLoans,get covered(){return curtain}};
})();
