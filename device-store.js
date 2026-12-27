'use strict';
// Encrypted journals and an optional non-extractable, origin-local key live in IDB.
// A local marker prevents older
// releases from treating a migrated vault as a new, empty installation.
async function deviceStore(local,dbFactory=globalThis.indexedDB){
 const key='studio.protected.4',prefix='plus-idb-1:',dbName='sarmaye-plus-v1',bioPrefix='plus.bio.1:';
 const unavailable=()=>Error('دسترسی به پایگاه داده ممکن نیست. داده‌های مرورگر را پاک نکنید.');
 let db=null,opening=null;
 const openDb=()=>{
  if(db)return Promise.resolve(db);
  if(opening)return opening;
  opening=new Promise((resolve,reject)=>{
   const r=dbFactory.open(dbName,1);
   r.onupgradeneeded=()=>r.result.createObjectStore('vault');
   r.onsuccess=()=>{
    const conn=r.result;
    conn.onversionchange=()=>{conn.close();if(db===conn)db=null};
    conn.onclose=()=>{if(db===conn)db=null};
    db=conn;opening=null;resolve(conn);
   };
   r.onerror=r.onblocked=()=>{opening=null;reject(unavailable())};
  });
  return opening;
 };
 async function txStore(mode='readonly'){
  let conn=await openDb();
  try{return conn.transaction('vault',mode)}
  catch{
   db=null;
   conn=await openDb();
   return conn.transaction('vault',mode);
  }
 }
 await openDb();
 const read=async id=>{
  const tx=await txStore('readonly');
  return new Promise((resolve,reject)=>{
   const r=tx.objectStore('vault').get(id);
   r.onerror=()=>reject(unavailable());r.onsuccess=()=>resolve(r.result);
  });
 };
 async function fingerprint(text){
   return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))).join('-');
 }
 let marker=local.getItem(key),entry=await read('active');
 if(entry&&marker!==entry.marker){
   // Recovery after IDB committed but the page closed before publishing the marker.
   if(entry.parent!==marker&&marker!==null&&!(entry.legacy&&marker.startsWith('{')&&entry.legacy===await fingerprint(marker)))throw unavailable();
   try{local.setItem(key,entry.marker);marker=entry.marker}catch{
     if((await read('active'))?.marker!==entry.marker)throw unavailable();
   }
 }
 if(!entry&&marker?.startsWith(prefix))throw unavailable();
 // Keep three prior active days plus the previous write. No timer or cloud is required.
 const day=ms=>Math.floor((ms+3.5*60*60*1000)/86400000); // Tehran, UTC+03:30
 const security=text=>{const {pass,bio}=JSON.parse(text);return JSON.stringify([pass,bio])};
 let lastSecurity=entry?security(entry.text):null;
 // The public random ID is a second commit marker, never key material.
 // The journal and its recovery points have no pointer to this record.
 const directMarker='plus.direct.1',slot='direct-entry-v1';
 const directId=()=>local.getItem(directMarker);
 const readDirect=()=>read(slot);
 async function updateDirect(id,next,signal){
   const tx=await txStore('readwrite'),os=tx.objectStore('vault');
   await new Promise((resolve,reject)=>{
     const active=os.get('active'),stored=os.get(slot);
     stored.onsuccess=()=>{
       try{
         if(signal?.aborted||!entry||active.result?.marker!==entry.marker||
            local.getItem(key)!==marker||directId()!==id){tx.abort();return}
         if(next)os.put(next,slot);
         else os.delete(slot);
       }catch{tx.abort()}
     };
     tx.oncomplete=resolve;
     tx.onabort=()=>reject(unavailable());
   });
 }
 async function enableDirect(dataKey,signal,validate){
   if(directId()||!entry||dataKey?.extractable!==false||!globalThis.navigator?.locks)throw unavailable();
   const id=crypto.randomUUID();
   try{
     await updateDirect(null,{id,key:dataKey},signal);
     const stored=await readDirect();
     if(stored?.id!==id)throw unavailable();
     await validate(stored.key);
     if(signal?.aborted||directId()||local.getItem(key)!==marker)throw unavailable();
     local.setItem(directMarker,id);
   }catch{
     // Without the matching marker a partial write cannot opt the user in.
     if(!directId())await updateDirect(null,null).catch(()=>{});
     throw Error('ورود مستقیم فعال نشد. با رمز وارد شوید. فضای ذخیره و پشتیبانی دستگاه را بررسی کنید.');
   }
 }
 async function disableDirect(){
   // Remove consent synchronously even if the page closes during IDB cleanup.
   local.removeItem(directMarker);
   await updateDirect(null,null);
 }
 let directory=null,folderStatus='',queue=Promise.resolve();
 function folderFailed(dest,message){
   if(dest!==directory)return;
   directory=null;
   folderStatus=message+' از پشتیبان دستی استفاده کنید.';
 }
 function copy(record){
   const dest=directory;
   if(!dest)return;
   folderStatus='در حال نوشتن نسخهٔ رمزدار…';
   queue=queue.then(async()=>{
     if(dest!==directory)return;
     if(record.text.length>64*1024*1024){
       folderFailed(dest,'حجم همهٔ دفترها بیش از ۶۴ مگابایت است. هر دفتر را جداگانه ذخیره کنید.');
       return;
     }
     // New file each time. Never modify a user's existing backup.
     const name='Sarmaye-PLUS-'+record.time+'-'+crypto.randomUUID()+'.json';
     const handle=await dest.getFileHandle(name,{create:true});
     const stream=await handle.createWritable();
     try{await stream.write(record.text);await stream.close()}catch(e){await stream.abort().catch(()=>{});throw e}
     if(await (await handle.getFile()).text()!==record.text)throw Error();
     if(dest===directory)folderStatus='نسخهٔ رمزدار در پوشه ذخیره و بررسی شد.';
   }).catch(()=>folderFailed(dest,'ذخیره یا بررسی نسخهٔ پوشه ناموفق بود.'));
 }
 async function publish(text,rotate=true){
  if(local.getItem(key)!==marker)throw unavailable();
  // Do not create a second unpublished generation if local storage is full.
  if(entry&&marker!==entry.marker){
    if((await read('active'))?.marker!==entry.marker||local.getItem(key)!==marker)throw unavailable();
    try{local.setItem(key,entry.marker);marker=entry.marker}
    catch{throw Error('ثبت جدید انجام نشد. فضای ذخیره‌سازی را بررسی کنید. آخرین ثبت محفوظ است.')}
  }
  const next={text,marker:prefix+crypto.randomUUID(),parent:entry?.marker??null,time:Date.now()};
  const previous=entry,auth=security(text),same=lastSecurity===auth;
  const newDay=previous&&day(previous.time)<day(next.time);
  if(!entry&&marker)next.legacy=await fingerprint(marker);
  try{
   const tx=await txStore('readwrite'),os=tx.objectStore('vault');
   await new Promise((resolve,reject)=>{
    const req=os.get('active');
    let conflict=false;
    req.onsuccess=()=>{
     if(req.result?.marker!==previous?.marker||local.getItem(key)!==marker){conflict=true;tx.abort();return}
     if(previous){
      if(same)os.put(previous,'previous');
      else os.delete('previous');
      if(!same||newDay&&rotate){
       const index=os.get('days');
       index.onsuccess=()=>{
        const old=index.result||[];
        const kept=same?[{time:previous.time,marker:previous.marker},...old.filter(i=>day(i.time)!==day(previous.time))].slice(0,3):[];
        for(const i of old)if(!kept.some(k=>k.marker===i.marker))os.delete('day:'+i.marker);
        if(same)os.put(previous,'day:'+previous.marker);
        os.put(kept,'days');
       };
      }
     }
     if(!same)os.delete(slot);
     os.put(next,'active');
    };
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error?.name==='QuotaExceededError'?tx.error:Error(conflict?'دفتر در پنجرهٔ دیگری تغییر کرد. صفحه را دوباره باز کنید.':'ذخیره نشد. فضای آزاد دستگاه را بررسی کنید.'));
   });
  }catch(e){
   if(e.name!=='QuotaExceededError')throw e;
   // Never trade a successful journal save for an optional daily copy.
   if(rotate&&same&&newDay)return publish(text,false);
   throw Error('ذخیره نشد. فضای دستگاه را بررسی کنید. داده‌های مرورگر را پاک نکنید.');
  }
  if(directory && previous && JSON.parse(previous.text).pass.salt!==JSON.parse(text).pass.salt){
   directory=null;
   folderStatus='پس از تغییر رمز، پوشه را دوباره انتخاب کنید.';
  }
  if(!same)try{local.removeItem(directMarker)}catch{}
  lastSecurity=auth;entry=next;
  try{local.setItem(key,next.marker);marker=next.marker}
  catch{
    // The IDB transaction already committed. Reporting a failed save invites a duplicate.
    const saved=await read('active');
    if(saved?.marker!==next.marker||saved.text!==text)throw unavailable();
  }
  copy(next);
 }
 return {
  directId,directMarker,readDirect,enableDirect,disableDirect,
  getItem(k){
   if(k!==key)return local.getItem(k);
   if(local.getItem(key)!==marker)throw unavailable();
   return entry?.text??marker;
  },
  async setItem(k,text){if(k===key)await publish(text);else local.setItem(k,text)},
  removeItem:k=>local.removeItem(k),
  previous:()=>read('previous'),
  async points(){
   const days=await read('days')||[];
   return {time:entry?.time,days};
  },
  async point(marker){
   if(!(await read('days')||[]).some(d=>d.marker===marker))throw unavailable();
   const point=await read('day:'+marker);
   if(!point||point.marker!==marker||security(point.text)!==lastSecurity)throw unavailable();
   return point;
  },
  async clearBioKeys(){
   const tx=await txStore('readwrite'),os=tx.objectStore('vault');
   await new Promise((resolve,reject)=>{
    const req=os.getAllKeys();
    req.onsuccess=()=>{
     for(const k of req.result||[]){
      if(typeof k==='string'&&k.startsWith('bioKey:'))os.delete(k);
     }
    };
    tx.oncomplete=resolve;
    tx.onerror=tx.onabort=()=>reject(unavailable());
   });
   try{
    if(typeof local.key==='function'&&typeof local.removeItem==='function'){
     const toDel=[];
     for(let i=0;i<(local.length||0);i++){
      const k=local.key(i);
      if(typeof k==='string'&&k.startsWith(bioPrefix))toDel.push(k);
     }
     for(const k of toDel)local.removeItem(k);
    }
   }catch{}
  },
  async upgrade(){if(!entry&&marker)await publish(marker)},
  async choose(authorized){
   let handle;
   try{handle=await window.showDirectoryPicker({mode:'readwrite'})}
   catch(err){
     if(err.name!=='AbortError' && authorized?.())folderFailed(null,'دسترسی به پوشه ممکن نیست.');
     throw err;
   }
   if(!entry || !authorized?.())throw unavailable();
   directory=handle;copy(entry);await queue;
   if(directory!==handle)throw unavailable();
  },
  stop(){directory=null;folderStatus=''},
  status:()=>folderStatus,active:()=>!!directory,
  close:()=>{db?.close();db=null}
 };
}
if(typeof module!=='undefined')module.exports=deviceStore;
