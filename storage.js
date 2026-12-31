'use strict';
function journalStore(storage,codec,ledger,beforeMigration){
 const vaultKey='studio.protected.4',keys=['studio.sandbox.1','studio.practice.2'];
 // These slots exist only inside the protected envelope. Never read or
 // write a plaintext fallback, even when a session expires during a save.
 const plusKeys=['studio.plus.import.1','studio.plus.example.1'];
 const plusKey=sample=>plusKeys[Number(sample)];
 const isPlus=k=>plusKeys.includes(k);
 let session=null,books=null,base=null,revision=0;
 const get=k=>storage.getItem(k);
 const secured=()=>get(vaultKey)!==null;
 const synced=()=>get(vaultKey)===base;
 const current=k=>session?books[k]??null:isPlus(k)||secured()?null:get(k);
 const stale=()=>{throw Error('دفتر تغییر کرده است. صفحه را دوباره باز کنید.')};
 const locked=fn=>globalThis.navigator?.locks?navigator.locks.request(vaultKey,async()=>fn()):fn();
 function validate(events,practice,prior=events){
   if(!Array.isArray(events)||events.length>60000)throw Error('تعداد ثبت‌ها نامعتبر است.');
   for(const e of events){
     if(!e||typeof e.kind!=='string'||!Object.hasOwn(ledger.types,e.kind)&&!['reverse','smsLink'].includes(e.kind)||!(e.at>0&&e.at<=8640000000000000))throw Error('ثبت نامعتبر است.');
     for(const field of ['cheque','replaces','dest','destLoc','order','account','property','to','loan','lease','target','currency','type','link','inLink','ruleId','catId','recurringId','tenantId','targetId','locId']){
       if(field in e&&(typeof e[field]!=='string'||!/^[a-zA-Z0-9_-]{1,96}$/.test(e[field])||Object.hasOwn(Object.prototype,e[field])))throw Error('شناسهٔ نامعتبر');
     }
     if(e.credit!=null&&typeof e.credit!=='boolean'||e.dueIndex!=null&&(!Number.isInteger(e.dueIndex)||e.dueIndex<0)||e.link!==undefined||e.linkedCheque!==undefined||e.chequeLink!==undefined||e.inLink!==undefined||e.inReceipt!==undefined||e.coverNext!=null&&typeof e.coverNext!=='boolean')throw Error('ثبت ناشناخته');
     for(const f of ['archived','deleted','active','excludeWealth','inArrears','feeInSettlement','allowOver','refundOver','settleEarly'])if(f in e&&typeof e[f]!=='boolean')throw Error('مقدار منطقی نامعتبر');
     for(const f of ['note','name','tenant','category','bank','accountNo','card','expiry','iban','color','assetCode','expenseUse','excessMode','lender','contractNo','keyword','icon','previousName','reason','usage','mode','address','alias','source','holder','method','phone','nationalId','smsTemplate','op','party','ref','location','defaultAccount'])if(f in e&&typeof e[f]!=='string')throw Error('متن نامعتبر');
     for(const f of ['amount','term','quantity','fee','paidBefore','paidAtCheck','flow','deposit','part','principal','day','horizon','assetUnits','recurringMonth','monthlyLiving','paidBeforeCount','defaultInterest','rateBps','yearBuilt','endCount','chequeAmount','remindDays','usdRate','goldRate','monthlyRent','due','mkt','rate','expected','observed'])if(e[f]!=null&&!Number.isSafeInteger(e[f])&&!(f==='amount'&&ledger.bankAmount(e.kind,e[f])||f==='flow'&&e.kind==='smsLink'&&ledger.cashValue(Math.abs(e.flow))&&typeof e.flow==='number'))throw Error('عدد نامعتبر');
     for(const f of ['area','builtArea'])if(e[f]!=null&&(typeof e[f]!=='number'||!Number.isFinite(e[f])||e[f]<=0))throw Error('مساحت نامعتبر');
     if(e.purchase!==undefined&&e.purchase!==null&&(typeof e.purchase!=='object'||Array.isArray(e.purchase)))throw Error('اطلاعات خرید نامعتبر');
     if(e.owner!==undefined&&(typeof e.owner!=='object'||!e.owner||Array.isArray(e.owner)))throw Error('اطلاعات مالکیت نامعتبر');
     if(e.receipt!=null&&(typeof e.receipt!=='string'||!/^[a-f0-9]{64}$/.test(e.receipt)))throw Error('شناسهٔ پیامک نامعتبر');
     if(e.start&&(!Number.isInteger(e.start.y)||!Number.isInteger(e.start.m)||!Number.isInteger(e.start.d)))throw Error('تاریخ نامعتبر');
     if(e.installments!==undefined&&!Array.isArray(e.installments))throw Error('جدول اقساط نامعتبر');
     if(e.dueIndices!==undefined&&(!Array.isArray(e.dueIndices)||!e.dueIndices.length||e.dueIndices.length>600||!e.dueIndices.every(i=>Number.isInteger(i)&&i>=0)))throw Error('فهرست اقساط انتخابی نامعتبر');
     if(e.manualQuote!==undefined&&(!e.manualQuote||typeof e.manualQuote!=='object'||Array.isArray(e.manualQuote)))throw Error('نرخ دستی نامعتبر');
   }
   // Every split must be complete, in the original order, and in the same direction.
   let split=null;
   for(const e of events){
     if(!split&&e.split===undefined)continue;
     const x=e.split;
     if(!x||e.kind!=='payPartner'||e.external||!e.account||!Number.isSafeInteger(x.count)||x.count<2||
       !Number.isSafeInteger(x.total)||x.total<1||!e.settlementYear||typeof x.id!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(x.id))throw Error('تسویهٔ چندردیفی معتبر نیست.');
     if(!split)split={...x,next:1,left:x.total,at:e.at,year:e.settlementYear,dir:e.direction};
     if(split.id!==x.id||split.next!==x.index||split.count!==x.count||split.total!==x.total||
       split.at!==e.at||split.year!==e.settlementYear||split.dir!==e.direction||
       e.id!==(x.index===1?'partner_':'pl_'+x.index+'_')+x.id)throw Error('ترتیب ردیف‌های تسویه صحیح نیست.');
     split.left-=e.amount;
     if(++split.next>split.count){
       if(split.left!==0)throw Error('جمع ردیف‌های تسویه برابر نیست.');
       split=null;
     }
   }
   if(split)throw Error('تسویهٔ چندردیفی ناقص است.');
   return ledger.read(events,practice,null,prior);
 }
 function verifyPlus(r,k){
   const t=r.transfer;
   const bad=()=>{throw Error('مشخصات دفتر یا سوابق انتقال معتبر نیست.')};
   if(!t||t.version!==1||typeof t.sample!=='boolean'||plusKey(t.sample)!==k||
      typeof t.id!=='string'||!/^[a-f0-9-]{36}$/.test(t.id)||!Number.isSafeInteger(t.at)||!Number.isFinite(new Date(t.at).getTime())||
      !Number.isInteger(t.count)||t.count<1||t.count>r.events.length||!Array.isArray(t.origins)||
      !Number.isInteger(t.covered)||!Array.isArray(t.omitted)||t.omitted.some(x=>typeof x!=='string'))bad();
   const base=r.events.slice(0,t.count),idSet=new Set(base.map(e=>e.id)),seen=new Set();
   const first=ledger.read(base,true,null,base);
   if(first.summary.net!==t.net){
     // A pre-16 archive could include unpriced currencies valued at demo rates.
     // Verify that original snapshot, but always show the corrected ledger.
     if(!t.historical||t.pricingVersion||ledger.totals({...first.state,rates:Object.fromEntries(
       Object.keys(ledger.names).map(c=>[c,first.state.rates[c]||ledger.rates[c]]))}).net!==t.net)bad();
   }
   if(t.historical===true){
     if(Object.values(first.state.cash).some(x=>x<0))bad();
   }
   const payouts=new Set(base.filter(e=>e.kind==='payPartner'&&e.settlementYear&&!e.external).map(e=>e.id));
   if(t.historical===true||t.reviewVersion===1||payouts.size){
     for(const book of [r,r.previous,r.beforeRestore])if(book&&book.events.some(e=>e.kind==='reverse'&&idSet.has(e.target)))bad();
   }
   for(const pair of t.origins){
     if(!Array.isArray(pair)||pair.length!==2||!idSet.delete(pair[0])||!Array.isArray(pair[1])||!pair[1].length)bad();
     if(payouts.has(pair[0])&&pair[1].length!==1)bad();
     for(const id of pair[1]){
       if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(id)||seen.has(id))bad();
       seen.add(id);
     }
   }
   if(seen.size!==t.covered||[...payouts].some(id=>idSet.has(id)))bad();
   if(t.adjustments!==undefined){
     if(!Array.isArray(t.adjustments)||!t.adjustments.length||t.adjustments.length>seen.size)bad();
     const original=new Set(),entries=new Map(base.map(e=>[e.id,e]));
     const bySource=new Map();
     for(const [key,ids] of t.origins)for(const id of ids)bySource.set(id,entries.get(key));
     let prev=0;
     for(const x of t.adjustments){
       if(!x||!Number.isInteger(x.row)||x.row<=prev||x.row>t.covered||original.has(x.id)||!seen.has(x.id)||
          !(x.after>0)||ledger.rialProposal(x.before)!==x.after)bad();
       const e=bySource.get(x.id);
       if(payouts.has(e.id))bad();
       if(['income','expense','newAccount','transfer','fxMark','bankRecord','deposit','rent','refund'].includes(e.kind)&&e.amount!==x.after)bad();
       prev=x.row;original.add(x.id);
     }
   }
   for(const snap of [r.previous,r.beforeRestore])if(snap&&!compareEvents(base,snap.events.slice(0,t.count)).identical)bad();
 }
 function sameTransfer(r,next){
   return canonicalRecord(r.transfer)===canonicalRecord(next.transfer)&&
     compareEvents(r.events.slice(0,r.transfer.count),next.events.slice(0,r.transfer.count)).identical;
 }
 function parse(raw,k,includeBook=false,prior){
   const r=JSON.parse(raw);
   if(!keys.includes(k)&&!isPlus(k))throw Error('دفتر ناشناخته');
   for(const book of [r,r.previous,r.beforeRestore])if(book&&book.events.some((e,i)=>
     ledger.historyKinds.includes(e.kind)&&(!isPlus(k)||r.transfer?.historical!==true||i>=r.transfer.count)))
       throw Error('سابقه فقط در بخش ثابت دفتر منتقل‌شده مجاز است.');
   const book=validate(r.events,k!==keys[0],prior);
   for(const h of [r.previous,r.beforeRestore])if(h){
     if(!Number.isSafeInteger(h.at)||!Number.isFinite(new Date(h.at).getTime()))throw Error();
     validate(h.events,k!==keys[0]);
   }
   if(isPlus(k))verifyPlus(r,k);
   else if(r.transfer)throw Error('دفتر منتقل‌شده باید جداگانه ذخیره شود.');
   return includeBook?{record:r,book}:r;
 }
 function checkBundle(bundle){
   if(!bundle||typeof bundle!=='object'||Array.isArray(bundle)||keys.some(k=>!Object.hasOwn(bundle,k)))throw Error('پشتیبان همهٔ دفترهای اصلی را ندارد.');
   for(const [k,stored] of Object.entries(bundle)){
     if(typeof stored!=='string')throw Error('قالب دفتر نامعتبر است.');
     parse(stored,k);
   }
 }
 const empty=()=>!secured()&&keys.every(k=>get(k)===null);
 // Bind consent to the exact unsecured records shown at review time.
 const drafts=()=>keys.map(get);
 async function install(pw,bundle,signal,confirmed){
   const version=revision,previous=confirmed?confirmed.slice():keys.map(()=>null);
   const unchanged=()=>!secured()&&keys.every((k,i)=>get(k)===previous[i]);
   if(!unchanged())stale();
   checkBundle(bundle);
   const {text}=await codec.create(pw,bundle),test=await codec.unlock(pw,text);
   if(JSON.stringify(test.books)!==JSON.stringify(bundle))throw Error('بررسی بازخوانی پشتیبان ناموفق بود.');
   await locked(async()=>{
    check(version);
    if(!unchanged()||signal?.aborted)stale();
    await write(vaultKey,text);
    // Keep the originals until encrypted storage has actually committed.
    keys.forEach((k,i)=>{if(previous[i]!==null&&get(k)===previous[i])storage.removeItem(k)});
    if(version!==revision)stale();
    base=text;session=test.session;books=test.books;revision++;
   });
 }
 async function exportAll(pw,filePassword=pw){
   codec.requireBackupPassword(filePassword);
   if(typeof pw!=='string')stale();
   const version=revision;
   if(!session)stale();
   check(version);
   const original=books;
   const verified=await codec.unlock(pw,base);
   check(version);
   if(JSON.stringify(verified.books)!==JSON.stringify(original))stale();
   checkBundle(original);
   // The portable copy gets a fresh data key. Never include a device credential or inbox.
   const {text}=await codec.create(filePassword,original);
   if(text.length>64*1024*1024)throw Error('برای حجم بیش از ۶۴ مگابایت از هر دفتر جداگانه خروجی بگیرید.');
   const restored=await codec.unlock(filePassword,text);
   check(version);
   if(JSON.stringify(restored.books)!==JSON.stringify(original))throw Error('بررسی پشتیبان ناموفق بود.');
   return text;
 }
 async function write(k,text){
   try{await storage.setItem(k,text)}catch(e){if(e.name==='Error')throw e;throw Error('ذخیره انجام نشد. فضای مرورگر را بررسی کنید.')}
 }
 function drop(){storage.stop?.();revision++;session=books=base=null}
 function check(v){if(v!==revision||!synced())stale()}
 const direct=()=>!!storage.directId?.();
 async function enableDirect(pw,signal){
   const v=revision;
   if(!session||!storage.enableDirect||direct()||signal?.aborted)stale();
   await verify(pw);
   await locked(async()=>{
     check(v);if(signal?.aborted||direct())stale();
     await storage.enableDirect(session.key,signal,async key=>{
       const verified=await codec.unlockDirect(key,base);
       check(v);
       if(signal?.aborted||JSON.stringify(verified.books)!==JSON.stringify(books))stale();
     });
   });
 }
 async function disableDirect(pw,signal){
   const v=revision;
   const owner=pw===undefined?null:await authenticated(pw);
   if(signal?.aborted)stale();
   await storage.disableDirect();
   if(direct())stale();
   if(owner){check(v);session=owner}
 }
 async function enterDirect(signal,requestedKey){
   const id=storage.directId?.();
   if(!id||signal?.aborted)stale();
   return enter(undefined,signal,requestedKey,id);
 }
 async function enter(pw,signal,requestedKey,directId){
   const v=++revision;let text=get(vaultKey);
   let r;
   if(directId){
     const grant=await storage.readDirect();
     if(!grant||grant.id!==directId||storage.directId()!==directId)stale();
     r=await codec.unlockDirect(grant.key,text);
   }else r=await codec.unlock(pw,text,signal,storage);
   // Only classify device I/O after authentication. Preserve wrong-password throttling.
   async function deviceStep(run){
     try{await run()}catch(cause){
       throw Object.assign(Error('دسترسی یا ذخیرهٔ دفتر کامل نشد. فضای آزاد دستگاه و اجازهٔ ذخیره را بررسی کنید. داده‌های برنامه را پاک نکنید.'),{code:'UPGRADE_STORAGE',cause});
     }
   }
   // Validate every journal. Keep only the selected replay for this unlock.
   let checked;
   for(const k of [...keys,...plusKeys]){
     if(isPlus(k)&&!Object.hasOwn(r.books,k))continue;
     const parsed=parse(r.books[k],k,k===requestedKey);
     if(k===requestedKey)checked={key:k,text:r.books[k],...parsed};
   }
   if(signal?.aborted||v!==revision||get(vaultKey)!==text)stale();
   await locked(async()=>{
     if(v!==revision||get(vaultKey)!==text)stale();
     if(directId){
       if(storage.directId()!==directId||(await storage.readDirect())?.id!==directId)stale();
       return; // A local grant must never authorize migration or key retirement.
     }
     const migrating=codec.envelope(text).format!==codec.journalFormat;
     if(migrating&&beforeMigration){
       await beforeMigration();
       if(signal?.aborted||v!==revision||get(vaultKey)!==text)stale();
     }
     if(storage.upgrade)await deviceStep(()=>storage.upgrade());
     const retire=r.session.bio?.mode==='idb';
     if(retire || migrating){
       // Only retire the legacy binding after password authentication and journal validation.
       const next=retire?{...r.session,bio:null}:r.session;
       const packed=await codec.pack(next,r.books);
       if(signal?.aborted||v!==revision||get(vaultKey)!==text)stale();
       await deviceStep(()=>write(vaultKey,packed));
       text=packed;
       r.session=next;
     }
     if(storage.clearBioKeys)await deviceStep(()=>storage.clearBioKeys());
   });
   if(signal?.aborted||v!==revision||get(vaultKey)!==text)stale();
   if(directId&&storage.directId()!==directId)stale();
   session=r.session;books=r.books;base=text;
   return checked;
 }
 async function enable(pw,k,raw,record,signal,plus){
   if(!keys.includes(k))stale();
   const v=revision,prev=keys.map(get);
   if(secured()||get(k)!==raw)stale();
   const both=Object.fromEntries(keys.map((name,i)=>[name,prev[i]??JSON.stringify(name===k?record:{events:i?[]:ledger.demo(Date.now())})]));
   if(plus){
     const dest=plusKey(plus.transfer.sample),text=JSON.stringify(plus);
     parse(text,dest);both[dest]=text;
   }
   for(const name of keys)parse(both[name],name);
   const {text}=await codec.create(pw,both),r=await codec.unlock(pw,text);
   if(JSON.stringify(both)!==JSON.stringify(r.books))throw Error();
   await locked(async()=>{
     check(v);if(signal?.aborted||keys.some((name,i)=>get(name)!==prev[i]))stale();
     await write(vaultKey,text);
     for(const name of keys)storage.removeItem(name);
     if(v!==revision||signal?.aborted)stale();
     base=text;session=r.session;books=r.books;
   });
 }
 async function change(kind,pw,value,signal){
   const v=revision;
   const active=session?.secret?session:await authenticated(pw);
   check(v);
   const next=await codec.change(active,kind,pw,value,signal,storage);
   check(v);
   const text=await codec.pack(next,books);
   await locked(async()=>{
     check(v);if(signal?.aborted)stale();
     await write(vaultKey,text);if(v!==revision)stale();base=text;session=next;revision++;
   });
   if(kind==='password'||kind==='remove')await storage.clearBioKeys?.();
 }
 async function authenticated(pw){
   const v=revision;
   if(!session||!synced()||typeof pw!=='string')stale();
   if(session.secret){
     await codec.verify(session,pw);
     check(v);return session;
   }
   const verified=await codec.unlock(pw,base);
   check(v);
   if(JSON.stringify(verified.books)!==JSON.stringify(books))stale();
   return verified.session;
 }
 async function verify(pw){
   await authenticated(pw);
   return true;
 }
 // Keep the native directory picker inside a fresh user gesture after verification.
 async function authorizeFolder(pw){
   codec.requireBackupPassword(pw);
   const v=revision;
   await verify(pw);
   return async()=>{
     check(v);
     await storage.choose(()=>v===revision && synced());
   };
 }
 // Synchronously enter codec.pair() with ZERO awaits before navigator.credentials.create().
 async function pairDevice(signal){
   if(!session||!synced())stale();
   if(!session.secret||direct())throw Error('ابتدا ورود مستقیم را خاموش کنید و با رمز وارد شوید.');
   const v=revision,active=session;
   const bio=await codec.pair(active,signal,storage);
   check(v);
   const next={...active,bio};
   const text=await codec.pack(next,books);
   await locked(async()=>{
     check(v);if(signal?.aborted)stale();
     await write(vaultKey,text);if(v!==revision)stale();base=text;session=next;revision++;
   });
   return bio.mode;
 }
 async function commit(k,raw,next,signal,includeBook=false,restore=false){
   const v=revision,text=JSON.stringify(next);
   const prior=restore?undefined:raw===null?[]:JSON.parse(raw).events;
   const {record:parsed,book}=parse(text,k,true,prior);check(v);
   if(isPlus(k)){
     if(!session||!secured())throw Error('برای نگهداری این دفتر ابتدا قفل را فعال کنید.');
     if(raw!==null&&!sameTransfer(JSON.parse(raw),parsed))throw Error('این نسخه به انتقال دیگری تعلق دارد.');
   }
   const both=session?{...books,[k]:text}:null;
   const packed=session?await codec.pack(session,both):null;
   await locked(async()=>{
     check(v);if(signal?.aborted||current(k)!==raw)stale();
     if(packed){await write(vaultKey,packed);if(v!==revision)stale();base=packed;books=both}
     else await write(k,text);
     revision++;
   });
   return includeBook?{text,book}:text;
 }
 function paired(){try{return bioMode()==='prf'}catch{return false}}
 function bioMode(){try{const b=codec.envelope(get(vaultKey)).bio;return b?(b.mode||'prf'):''}catch{return ''}}
 function needsBioUpgrade(){try{const b=codec.envelope(get(vaultKey)).bio;return !!(b&&b.mode==='idb')}catch{return false}}
 // Device-only sidecar. Never include an inbox or its credential in a journal or backup.
 async function inbox(k,value,seal){
   if(!session||!synced()||!isPlus(k)&&k!==keys[1])stale();
   const active=session;
   const result=await (seal?codec.sealInbox:codec.openInbox)(active,k,value);
   if(session!==active||!synced())stale();
   return result;
 }
 // Keep the required personal slot, but never carry its undo history into an empty book.
 // Repack with the same key so other books, their inboxes and device login remain usable.
 async function eraseBook(k,expected,pw,signal){
   const version=revision;
   if(!session||!expected||current(k)!==expected||!(k===keys[1]||isPlus(k)))stale();
   const auth=await authenticated(pw);
   check(version);
   if(signal?.aborted)stale();
   const next={...books};
   if(isPlus(k))delete next[k];
   else next[k]=JSON.stringify({events:[]});
   checkBundle(next);
   const packed=await codec.pack(auth,next);
   const verified=await codec.unlock(pw,packed);
   if(JSON.stringify(verified.books)!==JSON.stringify(next))throw Error('بازخوانی دفترها ناموفق بود.');
   await locked(async()=>{
     check(version);
     if(signal?.aborted||current(k)!==expected)stale();
     await write(vaultKey,packed);
     if(version!==revision)stale();
     base=packed;books=next;revision++;
   });
 }
 async function replaceAll(pw,bundle,signal){
   const version=revision;
   if(!session)stale();
   check(version);
   await verify(pw);
   check(version);
   if(signal?.aborted)stale();
   checkBundle(bundle);
   const {text}=await codec.create(pw,bundle);
   const test=await codec.unlock(pw,text);
   if(JSON.stringify(test.books)!==JSON.stringify(bundle))throw Error('بررسی بازخوانی پشتیبان ناموفق بود.');
   await locked(async()=>{
     check(version);
     if(signal?.aborted)stale();
     await write(vaultKey,text);
     if(version!==revision)stale();
     base=text;session=test.session;books=test.books;revision++;
   });
 }
 return {direct,enableDirect,disableDirect,enterDirect,authorizeFolder,checkBundle,empty,drafts,install,replaceAll,eraseBook,exportAll,inbox,vaultKey,plusKey,isPlus,sameTransfer,secured,paired,bioMode,needsBioUpgrade,current,parse,validate,enable,enter,drop,verify,pairDevice,change,commit};
}
function canonicalRecord(value){
 if(value===null||typeof value!=='object')return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(canonicalRecord).join(',')+']';
 return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonicalRecord(value[k])).join(',')+'}';
}
function eventDifferences(a,b){
 const l=new Map(a.map(e=>[e.id,e])),r=new Map(b.map(e=>[e.id,e])),rows=[];
 for(const [id,before] of l){
   const after=r.get(id);
   if(!after)rows.push({type:'onlyHere',before});
   else if(canonicalRecord(before)!==canonicalRecord(after)){
     const fields=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(k=>canonicalRecord(before[k])!==canonicalRecord(after[k]));
     rows.push({type:'changed',before,after,fields});
   }
 }
 for(const [id,after] of r)if(!l.has(id))rows.push({type:'onlyFile',after});
 return rows;
}
function compareEvents(a,b){
 const rows=eventDifferences(a,b);
 const diff={onlyHere:0,onlyFile:0,changed:0,identical:!rows.length&&a.every((e,i)=>e.id===b[i].id)};
 for(const r of rows)diff[r.type]++;
 return diff;
}
if(typeof module!=='undefined')module.exports={journalStore,compareEvents,eventDifferences};
