'use strict';
// Notifications are computed from the current book. Only opaque read markers
// belong in local preferences. Opening an alert never acknowledges a payment.
const AlertCenter=(()=>{
 const prefix='plus.read.244.',memory=new Map();
 const scope=()=>prefix+key+'.'+(record.transfer?.id||'local');
 function seen(slot){
  try{
   const stored=JSON.parse(localStorage.getItem(slot)||'[]');
   if(Array.isArray(stored))return new Set([...stored,...(memory.get(slot)||[])]);
  }catch{}
  return new Set(memory.get(slot)||[]);
 }
 function mark(slot,ids){
  const next=seen(slot);
  for(const id of ids)next.add(id);
  const recent=[...next].slice(-4096);
  memory.set(slot,recent);
  if(!migrationSession)try{localStorage.setItem(slot,JSON.stringify(recent))}catch{toast('وضعیت خواندن فقط در این نشست حفظ می‌شود.')}
 }
 function collect(){
  const rows=Finance.collectNotifications(),sms=SmsBox.pendingStatus();
  if(sms)rows.push(sms);
  for(const [action,,title] of attentionItems()){
   const s=all.state;
   const pending=action==='openDeals'?Object.keys(s.orders).filter(k=>!s.orders[k].delivered||s.orders[k].paid!==s.orders[k].total):
    action==='page:exchange'?Object.keys(names).filter(k=>s.qty[k]&&(!s.rates[k]||!Market.today(s.rateDates?.[k],Date.now()))).map(k=>[k,s.rateDates?.[k]]):[];
   rows.push({token:action+JSON.stringify(pending),title,action,urgent:action==='backups'});
  }
  return rows.sort((a,b)=>Number(!!b.urgent)-Number(!!a.urgent));
 }
 async function identify(slot,rows){
  const encoder=new TextEncoder();
  return Promise.all(rows.map(async row=>{
   const tag=JSON.stringify([slot,row.token,!!row.urgent]);
   const hash=await crypto.subtle.digest('SHA-256',encoder.encode(tag));
   return {...row,id:Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')};
  }));
 }
 function paint(items,slot){
  const bell=$('#tools .bell244');if(!bell||studioLocked||slot!==scope())return;
  const read=seen(slot);
  const count=hidden||Sections.covered?0:items.filter(i=>!read.has(i.id)).length;
  bell.setAttribute('aria-label','مرکز اعلان‌ها'+(count?'، '+fa(count)+' خوانده‌نشده':''));
  bell.querySelector('span').textContent=count>99?'۹۹+':count?fa(count):'';
 }
 let sequence=0;
 function refresh(){
  const seq=++sequence,slot=scope();
  if(!$('#tools .bell244')||studioLocked||hidden||Sections.covered)return;
  identify(slot,collect()).then(items=>{if(sequence===seq)paint(items,slot)}).catch(()=>{});
 }
 function open(){
  if(hidden||Sections.covered)return toast('ابتدا نمایش اطلاعات را فعال کنید.');
  const slot=scope();
  show('مرکز اعلان‌ها','<div id="alerts244" role="status">در حال بررسی…</div>');
  const root=$('#alerts244');
  const current=()=>root.isConnected&&modal.open&&!studioLocked&&!hidden&&!Sections.covered&&scope()===slot;
  identify(slot,collect()).then(items=>{
   if(!current())return;
   let filter='all';
   const filters={all:'همه',new:'خوانده‌نشده',urgent:'ضروری',read:'خوانده‌شده'};
   function draw(){
    const read=seen(slot),unread=items.filter(i=>!read.has(i.id)).length;
    const perm=typeof Notification==='undefined'?'unsupported':Notification.permission;
    root.innerHTML='<div class="alertFilters244" role="group" aria-label="فیلتر اعلان">'+Object.entries(filters).map(([v,t])=>
     '<button type="button" aria-pressed="'+(v===filter)+'" data-alert-filter="'+v+'">'+t+'</button>').join('')+'</div>'+
     '<div class="between"><span>'+fa(unread)+' خوانده‌نشده</span><button type="button" class="plain" id="readAll244" '+(unread?'':'disabled')+'>خواندن همه</button></div>'+
     '<div id="alertList244"></div><p class="rt">خواندن اعلان، سررسید یا کار باز را حذف نمی‌کند. اعلان‌های خوانده‌شده تا رفع موضوع در همین فهرست می‌مانند.</p>'+
     '<div class="preview mt">'+row('مجوز اعلان مرورگر',perm==='granted'?'فعال':perm==='denied'?'مسدود':perm==='default'?'تنظیم نشده':'پشتیبانی نمی‌شود')+
     (perm==='default'?'<button type="button" id="reqNotifBtn" class="secondary full mt">فعال‌سازی اعلان مرورگر</button>':'')+
     (perm==='granted'?'<button type="button" id="testNotifBtn" class="secondary full mt">ارسال اعلان آزمایشی</button>':'')+'</div>';
    const list=$('#alertList244');
    items.forEach(item=>{
     const fresh=!read.has(item.id);
     if(filter==='new'&&!fresh||filter==='urgent'&&!item.urgent||filter==='read'&&fresh)return;
     const button=document.createElement('button');
     button.type='button';button.className='block between full alert244';button.dataset.do=item.action;
     button.innerHTML='<span><b>'+esc(item.title)+'</b><small class="captionLine">'+esc(item.sub||'')+'</small></span><small class="'+(item.urgent?'neg':'')+'">'+
      (item.urgent?'ضروری · ':'')+(fresh?'جدید':'خوانده‌شده')+'</small>'+I('next',16);
     button.onclick=()=>{if(current()){mark(slot,[item.id]);paint(items,slot)}};
     list.append(button);
    });
    if(!list.children.length)list.innerHTML='<p class="empty">اعلانی در این فهرست نیست.</p>';
    for(const button of root.querySelectorAll('[data-alert-filter]'))button.onclick=()=>{
     filter=button.dataset.alertFilter;draw();root.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    };
    $('#readAll244').onclick=()=>{mark(slot,items.map(i=>i.id));draw();root.querySelector('[aria-pressed=true]').focus({preventScroll:true})};
    if($('#reqNotifBtn'))$('#reqNotifBtn').onclick=async()=>{try{await Notification.requestPermission();if(current())draw()}catch{toast('امکان فعال‌سازی نبود.')}};
    if($('#testNotifBtn'))$('#testNotifBtn').onclick=()=>{try{new Notification('سرمایه پلاس',{body:'اعلان آزمایشی'});toast('اعلان ارسال شد.')}catch{toast('ارسال اعلان ممکن نیست.')}};
    paint(items,slot);
   }
   draw();
  }).catch(()=>{if(current())root.textContent='نمایش اعلان‌ها ممکن نشد. دوباره تلاش کنید.'});
 }
 window.addEventListener('storage',e=>{if(e.key?.startsWith(prefix)){memory.delete(e.key);if(!studioLocked)refresh()}});
 return {refresh,open};
})();
