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
  const p=await c.newPage();await p.goto('https://test.invalid/');
  for(const name of ['book','storage','protection','device-store'])await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8')});
  const result=await p.evaluate(async()=>{
    const key='studio.practice.2',pw=crypto.randomUUID(),base=Date.now()-40000;
    let events=[{kind:'newAccount',name:'test',id:'bank',amount:1000000000,at:base}];
    const legacy=journalStore(localStorage,Protection,Book);
    await legacy.enable(pw,key,null,{events});
    const old=localStorage.getItem(legacy.vaultKey);
    const db=await deviceStore(localStorage),v=journalStore(db,Protection,Book);
    await v.enter(pw);
    if(db.getItem(v.vaultKey)!==old||!localStorage.getItem(v.vaultKey).startsWith('plus-idb-1:'))throw Error('migration');
    const other=await deviceStore(localStorage),stale=journalStore(other,Protection,Book);
    await stale.enter(pw);const staleText=stale.current(key);
    const writes=[];
    window.showDirectoryPicker=async()=>({getFileHandle:async name=>{
     let text;
     return {createWritable:async()=>({write:async data=>{text=data},close:async()=>writes.push({name,text})}),getFile:async()=>({text:async()=>text})};
    }});
    await db.choose();
    const text=v.current(key);
    events.push({id:'s',at:base+1,kind:'expense',account:'bank',amount:42});
    await v.commit(key,text,{events});
    let rejected=false;try{await stale.commit(key,staleText,{events:[]})}catch{rejected=true}
    if(!rejected)throw Error('stale writer');
    await new Promise(resolve=>setTimeout(resolve,50));
    if(writes.length!==2||writes[0].name===writes[1].name)throw Error('folder');
    const folder=await Protection.unlock(pw,writes[1].text);
    if(folder.books[key]!==v.current(key))throw Error('folder mismatch');
    db.stop();
    // Exercise the real browser file writer, without requesting access to a user's files.
    const nativeFiles=!!navigator.storage?.getDirectory;
    if(nativeFiles){
      const dir=await navigator.storage.getDirectory();
      window.showDirectoryPicker=async()=>dir;
      await db.choose();
      const entries=[];
      for await(const handle of dir.values())entries.push(handle);
      if(entries.length!==1||!db.status().includes('بررسی شد'))throw Error('folder verification: '+db.status());
      const file=await entries[0].getFile();
      const recovered=await Protection.unlock(pw,await file.text());
      if(recovered.books[key]!==v.current(key))throw Error('OPFS restore mismatch');
      db.stop();
    }
    const previous=v.current(key);
    for(let i=2;i<30000;i++)events.push({kind:'expense',account:'bank',id:crypto.randomUUID(),amount:i,at:base+i,note:'خرید تست'});
    const t=performance.now();
    await v.commit(key,previous,{events,previous:{events:events.slice(0,-1),at:Date.now()}});
    const saved=performance.now()-t;
    const prev=await Protection.unlock(pw,(await db.previous()).text);
    if(prev.books[key]!==previous)throw Error('previous');
    const reload=journalStore(await deviceStore(localStorage),Protection,Book);
    await reload.enter(pw);
    if(reload.current(key)!==v.current(key))throw Error('round trip');
    return [JSON.parse(reload.current(key)).events.length,Math.round(saved),db.getItem(v.vaultKey).length,nativeFiles];
  });
  assert.equal(result[0],30000);
  if(b.browserType()===chromium)assert.ok(result[3]);
  console.log('PASS legacy upgrade, conflict, folder simulation, previous point and 30k reload. Rows/ms/bytes',result.slice(0,3));
  console.log(result[3]?'PASS OPFS restore':'OPFS unavailable, manual export tested in browser.cjs');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
