const test = require('node:test');
const assert = require('node:assert/strict');
const protection = require('../protection');
const ledger = require('../book');
const {journalStore} = require('../storage');
const key = 'studio.practice.2';
const pw = crypto.randomUUID();
const events = [
  {at:1798243200000,id:'a',kind:'newAccount',name:'الف',amount:10000000},
  {at:1798243200001,id:'loan',kind:'loan',name:'وام',amount:10000000,principal:100000000,
    start:{y:1405,m:10,d:5},term:12,credit:true,account:'a',fee:2000000}
];

test('D07 older readers must reject new journals and single-book backups before replay', async () => {
  const bundle = {[key]:JSON.stringify({events}), 'studio.sandbox.1':JSON.stringify({events:[]})};
  const {text} = await protection.create(pw,bundle);
  assert.equal(JSON.parse(text).format,'studio-journal-2');
  const archive = await protection.exportFile(pw,events,true);
  assert.equal(JSON.parse(archive).format,'studio-backup-2');
  assert.deepEqual((await protection.importFile(pw,archive)).events,events);
  const oldTag = {...JSON.parse(text), format:'studio-journal-1'};
  await assert.rejects(protection.unlock(pw,JSON.stringify(oldTag)));
  assert.throws(()=>protection.envelope('{"format":"studio-journal-3"}'), /نسخه/);
});

test('D07 authenticated upgrade keeps the loan journal and its independent accounting intact', async () => {
  const map = new Map();
  const storage = {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  const vault = journalStore(storage,protection,ledger);
  const bundle = {[key]:JSON.stringify({events}), 'studio.sandbox.1':JSON.stringify({events:[]})};
  const {session,text} = await protection.create(pw,bundle);
  const old = JSON.parse(text);
  old.format = 'studio-journal-1';
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encode = s=>new TextEncoder().encode(s);
  const ct = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode(old.format)},session.key,encode(JSON.stringify(bundle)));
  old.data = {iv:Buffer.from(iv).toString('base64'),ct:Buffer.from(ct).toString('base64')};
  map.set(vault.vaultKey,JSON.stringify(old));
  await assert.rejects(vault.enter('wrong pass'));
  assert.equal(map.get(vault.vaultKey)===JSON.stringify(old),true);
  await vault.enter(pw);
  assert.equal(JSON.parse(map.get(vault.vaultKey)).format,'studio-journal-2');
  assert.equal(vault.current(key),bundle[key]);
  const b = vault.validate(JSON.parse(vault.current(key)).events,true);
  assert.deepEqual([b.summary.cash,b.summary.principal,b.state.expense,b.summary.net],[108000000,100000000,2000000,8000000]);
});

test('D07 identify unsupported format separately from password failure',async()=>{
 const {text}=await protection.create(pw,{});
 const future=JSON.stringify({...JSON.parse(text),format:'studio-journal-3'});
 await assert.rejects(protection.unlock(pw,future),{code:'UNSUPPORTED_JOURNAL'});
 await assert.rejects(protection.unlock(crypto.randomUUID(),text),err=>err.code!=='UNSUPPORTED_JOURNAL');
});
