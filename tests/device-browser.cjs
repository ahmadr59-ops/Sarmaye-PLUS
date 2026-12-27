'use strict';
// Run separately with Playwright in an isolated browser context.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const b=process.env.BROWSER==='webkit'
  ?await webkit.launch({executablePath:webkit.executablePath()})
  :await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  const c=await b.newContext();
  await c.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8">'}));
  const p=await c.newPage();await p.goto('http://127.0.0.1/');
  for(const name of ['book','storage','protection','device-store'])await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8')});
  const result=await p.evaluate(async()=>{
    const key='studio.practice.2',pw=crypto.randomUUID(),base=Date.now()-40000;
    let events=[{kind:'newAccount',name:'test',id:'bank',amount:1000000000,at:base}];
    const legacy=journalStore(localStorage,Protection,Book);
    await legacy.enable(pw,key,null,{events});
    const old=localStorage.getItem(legacy.vaultKey);
    let failMarker=false;
    const storage={getItem:k=>localStorage.getItem(k),setItem(k,v){
     if(failMarker&&k===legacy.vaultKey)throw new DOMException('quota','QuotaExceededError');
     localStorage.setItem(k,v);
    }};
    const db=await deviceStore(storage),v=journalStore(db,Protection,Book);
    await v.enter(pw);
    if(db.getItem(v.vaultKey)!==old||!localStorage.getItem(v.vaultKey).startsWith('plus-idb-1:'))throw Error('migration');
    const other=await deviceStore(localStorage),stale=journalStore(other,Protection,Book);
    await stale.enter(pw);const staleText=stale.current(key);
    const writes=[];
    window.showDirectoryPicker=async()=>({getFileHandle:async name=>{
     let text;
     return {createWritable:async()=>({write:async data=>{text=data},close:async()=>writes.push({name,text})}),getFile:async()=>({text:async()=>text})};
    }});
    await (await v.authorizeFolder(pw))();
    const text=v.current(key);
    events.push({id:'s',at:base+1,kind:'expense',account:'bank',amount:42});
    failMarker=true;
    await v.commit(key,text,{events});
    const recoveredStore=await deviceStore(storage);
    if(recoveredStore.getItem(legacy.vaultKey)!==db.getItem(legacy.vaultKey))throw Error('lost committed write');
    let stopped=false;
    try{await db.setItem(legacy.vaultKey,old)}catch{stopped=true}
    if(!stopped)throw Error('unpublished write overwritten');
    failMarker=false;
    let rejected=false;try{await stale.commit(key,staleText,{events:[]})}catch{rejected=true}
    if(!rejected)throw Error('stale writer');
    await new Promise(resolve=>setTimeout(resolve,50));
    if(writes.length!==2||writes[0].name===writes[1].name)throw Error('folder');
    const folder=await Protection.unlock(pw,writes[1].text);
    if(folder.books[key]!==v.current(key))throw Error('folder mismatch');
    db.stop();
    // IA-03: a failed first copy must never leave the folder shown as active.
    const beforeFailure=db.getItem(v.vaultKey);
    for(const mode of ['unavailable','denied','write','mismatch']){
      window.showDirectoryPicker=async()=>{
        if(mode==='unavailable')throw new DOMException('unavailable','UnknownError');
        return {getFileHandle:async()=>{
          if(mode==='denied')throw new DOMException('denied','NotAllowedError');
          return {createWritable:async()=>({write:async()=>{if(mode==='write')throw Error('capacity')},close:async()=>{},abort:async()=>{}}),
            getFile:async()=>({text:async()=>''})};
        }};
      };
      let failed=false;
      try{await (await v.authorizeFolder(pw))()}catch{failed=true}
      if(!failed||db.active()||!db.status().includes('پشتیبان دستی')||db.getItem(v.vaultKey)!==beforeFailure)
        throw Error('IA-03 folder failure not recoverable: '+mode);
    }
    // Exercise the real browser file writer, without requesting access to a user's files.
    const nativeFiles=!!navigator.storage?.getDirectory;
    // Defer this failure until the independent IDB checks have also run.
    let opfsError=null;
    if(nativeFiles)try{
      const dir=await navigator.storage.getDirectory();
      window.showDirectoryPicker=async()=>dir;
      await (await v.authorizeFolder(pw))();
      const entries=[];
      for await(const handle of dir.values())entries.push(handle);
      if(entries.length!==1||!db.status().includes('بررسی شد'))throw Error('folder verification: '+db.status());
      const file=await entries[0].getFile();
      const recovered=await Protection.unlock(pw,await file.text());
      if(recovered.books[key]!==v.current(key))throw Error('OPFS restore mismatch');
      db.stop();
    }catch(err){opfsError=err.name+': '+err.message}
    // Roll across five Tehran dates using real IndexedDB and authenticated envelopes.
    const snapshots=[],clock=Date.now,start=Date.UTC(2026,4,10,12);
    try{
     for(let i=1;i<=5;i++){
      Date.now=()=>Math.max(clock(),start)+i*86400000;
      for(let j=0;j<2;j++){
       const old=v.current(key);
       events.push({id:'d'+i+'_'+j,at:base+1,kind:'expense',amount:1,account:'bank'});
       await v.commit(key,old,{events});
      }
      snapshots.push(v.current(key));
     }
     const {days}=await db.points();
     if(days.length!==3)throw Error('retention');
     for(const [i,d] of days.entries()){
      const snapshot=await db.point(d.marker),data=await Protection.unlock(pw,snapshot.text);
      if(data.books[key]!==snapshots[3-i])throw Error('day mismatch');
     }
     await v.change('password',pw,pw+'new');
     if((await db.points()).days.length||await db.previous())throw Error('old password retained');
     await v.change('password',pw+'new',pw);
    }finally{Date.now=clock}
    const previous=v.current(key);
    for(let i=events.length;i<30000;i++)events.push({kind:'expense',account:'bank',id:crypto.randomUUID(),amount:i,at:base+i,note:'خرید تست'});
    const t=performance.now();
    await v.commit(key,previous,{events,previous:{events:events.slice(0,-1),at:Date.now()}});
    const saved=performance.now()-t;
    const prev=await Protection.unlock(pw,(await db.previous()).text);
    if(prev.books[key]!==previous)throw Error('previous');
    // Simulate an orphaned legacy mirror and verify cleanup on authenticated entry.
    localStorage.setItem('plus.bio.1:cred-a', crypto.randomUUID());
    db.close();
    const reopenedBio=await deviceStore(localStorage);
    const reload=journalStore(reopenedBio,Protection,Book);
    await reload.enter(pw);
    if(localStorage.getItem('plus.bio.1:cred-a')!==null)throw Error('legacy mirror retained');
    if(reload.current(key)!==v.current(key))throw Error('round trip');
    return [JSON.parse(reload.current(key)).events.length,Math.round(saved),db.getItem(v.vaultKey).length,nativeFiles,opfsError];
  });
  assert.equal(result[0],30000);
  if(b.browserType()===chromium)assert.ok(result[3]);
  console.log('PASS three daily copies, password rotation, legacy upgrade, conflict, folder simulation, previous point and 30k reload. Rows/ms/bytes',result.slice(0,3));
  if(result[4])throw Error('OPFS restore failed: '+result[4]);
  console.log(result[3]?'PASS OPFS restore':'OPFS unavailable, manual export tested in browser.cjs');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
