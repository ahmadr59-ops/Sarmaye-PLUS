'use strict';
// Shared Layer (Step 2.4): UTF-8 BOM Excel-ready CSV exports (unified, finance,
// exchange, property, balances), encrypted GitHub Private-Repo Cloud Backup with
// commit-history browser & auto-backup pause, and Firebase REST Cloud Backup.
const Shared = (()=>{
const B = typeof module === 'undefined' ? Book : require('./book');

const csvCell = v => {
 if(v === null || v === undefined) return '""';
 let s = String(v);
 // Neutralize Excel formula injection on string values (never numeric types)
 if(typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = '\u200e' + s;
 return '"' + s.replace(/"/g, '""') + '"';
};
const jalaliStr = ts => {
 if(!ts) return '';
 const d = B.localDay(ts);
 return d.y + '/' + String(d.m).padStart(2, '0') + '/' + String(d.d).padStart(2, '0');
};
const joinCsv = rows => '\uFEFF' + rows.map(r => r.map(csvCell).join(',')).join('\r\n');

// ---- 1. UTF-8 BOM CSV Exports (5 Modes) ----
function buildCsv(book, mode = 'unified'){
 const s = book.state;
 const rows = [];
 if(mode === 'exchange'){
  rows.push(['نوع', 'تاریخ', 'ارز', 'مقدار', 'نرخ', 'کارمزد (تومان)', 'مبلغ تومانی', 'نرخ بازار', 'محل', 'طرف / دسته', 'وضعیت / توضیح']);
  for(const r of book.rows){
   const k = r.kind;
   if(['buy', 'sell'].includes(k)){
    rows.push([k === 'buy' ? 'خرید' : 'فروش', jalaliStr(r.at), r.currency, r.quantity / 100, r.amount, r.fee || 0, B.mul(r.quantity, r.amount), r.mkt || '', s.locations[r.loc] || '', r.party || '', r.note || '']);
   }else if(k === 'order'){
    const o = s.orders?.[r.id] || r;
    const rem = o.total - (o.paid || 0);
    const st = (o.delivered ? 'تحویل‌شده' : 'در انتظار تحویل') + ' · ' + (rem === 0 ? 'تسویه' : rem > 0 ? 'مانده ' + rem : 'اضافه ' + (-rem));
    rows.push([o.side === 'buy' ? 'معامله خرید' : 'معامله فروش', jalaliStr(r.at), o.currency, o.quantity / 100, o.rate, o.fee || 0, o.total, o.mkt || '', s.locations[o.loc] || '', o.party || '', [st, o.note].filter(Boolean).join(' — ')]);
   }else if(k === 'settle'){
    rows.push([r.refundOver ? 'تسویه اضافه‌پرداخت' : 'پرداخت/دریافت ارز', jalaliStr(r.at), r.currency, '', '', '', r.amount, '', r.external ? 'خارج از بانک' : (s.accounts[r.account] || ''), r.ref || '', r.note || '']);
   }else if(k === 'deliver'){
    rows.push(['تحویل ارز', jalaliStr(r.at), r.currency, '', '', '', r.amount, '', '', '', r.note || '']);
   }else if(k === 'fxStart'){
    rows.push(['موجودی اولیه ارز', jalaliStr(r.at), r.currency, r.quantity / 100, '', '', r.amount, '', s.locations[r.loc] || '', '', r.note || '']);
   }else if(k === 'fxSpend'){
    rows.push(['خرج ارز', jalaliStr(r.at), r.currency, r.quantity / 100, '', '', r.diff?.expense || 0, '', s.locations[r.loc] || '', r.category || 'سایر', r.note || '']);
   }else if(k === 'relocate'){
    rows.push(['جابه‌جایی', jalaliStr(r.at), r.currency, r.amount / 100, '', '', '', '', (s.locations[r.from] || '') + ' -> ' + (s.locations[r.to] || ''), '', r.note || '']);
   }else if(k === 'fxSwap'){
    const cross = r.quantity > 0 ? Math.round((r.received / r.quantity) * 1000) / 1000 : '';
    rows.push(['تبدیل ارز', jalaliStr(r.at), r.currency + '->' + r.dest, (r.quantity / 100) + '->' + (r.received / 100), cross, '', r.diff?.fx || '', '', (s.locations[r.loc] || '') + ' -> ' + (s.locations[r.destLoc] || ''), '', r.note || '']);
   }else if(k === 'fxCount'){
    rows.push(['شمارش صندوق', jalaliStr(r.at), r.currency, r.amount / 100, '', '', '', '', r.location || '', 'دفتر: ' + (r.expected / 100), r.note || '']);
   }else if(k === 'rate'){
    rows.push(['نرخ ارز', jalaliStr(r.at), r.currency, '', r.amount, '', '', '', '', '', '']);
   }
  }
  return joinCsv(rows);
 }
 if(mode === 'finance'){
  rows.push(['تاریخ', 'نوع', 'حساب', 'مقصد', 'دسته', 'نوع هزینه', 'مبلغ', 'کارمزد', 'گردش حساب', 'درآمد', 'هزینه', 'یادداشت']);
  for(const r of book.rows){
   if(!['newAccount','income','expense','transfer','loan','payment','balanceCheck','balanceAdjust','mergeAccount','investMark','investDelta','budget','recurring'].includes(r.kind)) continue;
   rows.push([
    jalaliStr(r.at), B.types[r.kind] || r.kind,
    s.accounts[r.account] || (r.kind === 'newAccount' ? r.name : ''),
    s.accounts[r.to] || '',
    r.category || '',
    r.expenseUse === 'durable' ? 'بادوام' : r.kind === 'expense' ? 'جاری' : '',
    r.amount, r.fee || 0, r.diff?.flow || 0, r.diff?.income || 0, r.diff?.expense || 0, r.note || ''
   ]);
  }
  return joinCsv(rows);
 }
 if(mode === 'property'){
  rows.push(['تاریخ', 'نوع', 'ملک', 'حساب / طرف', 'روش / منبع', 'مبلغ', 'درآمد (سهم من)', 'هزینه (سهم من)', 'ودیعه', 'یادداشت']);
  for(const r of book.rows){
   if(!['newPlace','placeMeta','lease','renewal','leaseMeta','closeLease','rent','priorRent','rentTarget','deposit','priorDeposit','refund','repair','recoverCost','payPartner','mark','cheque','chequeState','chequeMeta'].includes(r.kind)) continue;
   const propName = s.places[r.property] || (r.kind === 'newPlace' ? r.name : '');
   rows.push([
    jalaliStr(r.at), B.types[r.kind] || r.kind, propName,
    r.external ? (r.holder === 'partner' ? 'شریک' : 'خارج از بانک') : (s.accounts[r.account] || ''),
    r.method || r.source || r.purpose || r.status || '',
    r.amount, r.diff?.income || 0, r.diff?.expense || 0, r.diff?.debt || 0, r.note || ''
   ]);
  }
  return joinCsv(rows);
 }
 if(mode === 'balances'){
  const t = B.totals(s);
  rows.push(['بخش', 'نام', 'مقدار / سهم', 'واحد', 'ارزش تومانی']);
  for(const [id, name] of Object.entries(s.accounts)) rows.push([s.investments?.[id] ? 'سرمایه‌گذاری' : 'حساب بانکی', name, s.cash[id] || 0, 'تومان', s.cash[id] || 0]);
  for(const c of Object.keys(B.names)) if(s.qty[c]) rows.push(['ارز', B.names[c], s.qty[c] / 100, c, B.fxValue(s, c)]);
  for(const [id, name] of Object.entries(s.places)) rows.push(['ملک', name, (s.owners[id]?.share ?? 100) + '%', 'سهم', s.value[id] || 0]);
  for(const l of Object.values(s.loans)) rows.push(['وام (بدهی)', l.name, '', 'تومان', l.principal === null ? '' : -l.principal]);
  if(t.deposits) rows.push(['ودیعه (بدهی)', 'ودیعه‌های نزد من', '', 'تومان', -t.deposits]);
  if(t.partners) rows.push(['شریک (بدهی)', 'بدهی اجاره به شرکا', '', 'تومان', -t.partners]);
  if(t.receivables) rows.push(['شریک (طلب)', 'طلب از شرکا', '', 'تومان', t.receivables]);
  // Signed outstanding cash leg per order, already included by Book.totals.
  for(const [id, balance] of Object.entries(s.settlements)){
   if(!balance) continue;
   const order = s.orders[id];
   const label = balance > 0 ? 'صرافی (پیش‌پرداخت یا طلب)' : 'صرافی (پیش‌دریافت یا بدهی)';
   rows.push([label, [order?.currency, id].filter(Boolean).join(' · '), '', 'تومان', balance]);
  }
  const detail = rows.slice(1).reduce((sum, row) => sum + B.toRials(row[4] === '' ? 0 : row[4]), 0n);
  if(detail !== B.toRials(t.net)) throw Error('جمع ریز مانده‌ها با خالص دارایی برابر نیست.');
  rows.push(['جمع کل', t.unknown ? 'خالص با بدهی‌های معلوم' : 'خالص دارایی', '', 'تومان', t.net]);
  return joinCsv(rows);
 }
 // Unified chronological journal
 rows.push(['تاریخ', 'نوع', 'حساب', 'ملک', 'ارز', 'دسته', 'مبلغ', 'گردش نقد', 'درآمد', 'هزینه', 'خالص پس از ثبت', 'یادداشت']);
 for(const r of book.rows){
  rows.push([
   jalaliStr(r.at), B.types[r.kind] || r.kind,
   s.accounts[r.account] || (r.kind === 'newAccount' ? r.name : ''),
   s.places[r.property] || (r.kind === 'newPlace' ? r.name : ''),
   r.currency || '',
   r.category || '',
   r.amount, r.diff?.flow || 0, r.diff?.income || 0, r.diff?.expense || 0, r.net, r.note || ''
  ]);
 }
 return joinCsv(rows);
}

// ---- 2. Encrypted GitHub Private-Repo Cloud Backup Client ----
const githubCloud = (()=>{
 const validRepo = r => typeof r === 'string' && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(r.trim());
 const validPath = p => typeof p === 'string' && /^[A-Za-z0-9._-]{1,100}\.json$/.test(p.trim());
 function base64Encode(str){
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for(let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
 }
 function base64Decode(b64){
  const bin = atob(String(b64 || '').replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
 }
 async function ghFetch(url, token, opts = {}, fetchFn = fetch){
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 30000);
  try{
   const res = await fetchFn(url, {
    ...opts,
    headers: {Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, ...(opts.body ? {'Content-Type': 'application/json'} : {})},
    cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', signal: ctrl.signal
   });
   return res;
  }finally{clearTimeout(timer)}
 }
 async function verifyPrivateRepo(repo, token, fetchFn = fetch){
  if(!validRepo(repo)) throw Error('نام مخزن باید به شکل owner/repo باشد.');
  const res = await ghFetch('https://api.github.com/repos/' + repo.trim(), token, {}, fetchFn);
  if(!res.ok) throw Error('دسترسی به مخزن GitHub برقرار نشد (' + res.status + ').');
  const data = await res.json();
  if(data.private !== true) throw Error('برای حفظ امنیت، فقط مخزن خصوصی (Private) مجاز است.');
  return data;
 }
 async function uploadEncrypted({repo, path = 'sarmaye-plus-backup.json', token, encryptedText, expectedSha = '', message = 'Sarmaye PLUS encrypted backup'}, fetchFn = fetch){
  if(!validPath(path)) throw Error('نام فایل پشتیبان نامعتبر است.');
  await verifyPrivateRepo(repo, token, fetchFn);
  const url = 'https://api.github.com/repos/' + repo.trim() + '/contents/' + encodeURIComponent(path.trim());
  const curRes = await ghFetch(url, token, {}, fetchFn);
  let sha = '';
  if(curRes.ok){
   const cur = await curRes.json();
   sha = cur.sha || '';
   if(expectedSha && sha && expectedSha !== sha) throw Error('نسخهٔ دیگری روی GitHub ذخیره شده است (تعارض نسخه). ابتدا تاریخچه را بررسی کنید.');
  }else if(curRes.status !== 404) throw Error('بررسی فایل قبلی ناموفق بود (' + curRes.status + ').');
  const body = JSON.stringify({message, content: base64Encode(encryptedText), ...(sha ? {sha} : {})});
  const putRes = await ghFetch(url, token, {method: 'PUT', body}, fetchFn);
  if(!putRes.ok) throw Error('آپلود پشتیبان ناموفق بود (' + putRes.status + ').');
  const out = await putRes.json();
  return {sha: out.content?.sha || '', commitSha: out.commit?.sha || '', at: Date.now()};
 }
 async function listHistory({repo, path = 'sarmaye-plus-backup.json', token}, fetchFn = fetch){
  await verifyPrivateRepo(repo, token, fetchFn);
  const url = 'https://api.github.com/repos/' + repo.trim() + '/commits?path=' + encodeURIComponent(path.trim()) + '&per_page=15';
  const res = await ghFetch(url, token, {}, fetchFn);
  if(!res.ok) throw Error('دریافت تاریخچهٔ پشتیبان ناموفق بود (' + res.status + ').');
  const commits = await res.json();
  return (Array.isArray(commits) ? commits : []).map(c => ({
   sha: c.sha,
   date: c.commit?.committer?.date || c.commit?.author?.date || '',
   message: c.commit?.message || ''
  }));
 }
 async function downloadAtRef({repo, path = 'sarmaye-plus-backup.json', token, ref = ''}, fetchFn = fetch){
  await verifyPrivateRepo(repo, token, fetchFn);
  const url = 'https://api.github.com/repos/' + repo.trim() + '/contents/' + encodeURIComponent(path.trim()) + (ref ? '?ref=' + encodeURIComponent(ref) : '');
  const res = await ghFetch(url, token, {}, fetchFn);
  if(!res.ok) throw Error('دریافت فایل پشتیبان از GitHub ناموفق بود (' + res.status + ').');
  const data = await res.json();
  return base64Decode(data.content);
 }
 return {validRepo, validPath, verifyPrivateRepo, uploadEncrypted, listHistory, downloadAtRef};
})();

// ---- 3. Firebase REST Encrypted Cloud Backup Client ----
const firebaseCloud = (()=>{
 async function signIn({apiKey, email, password, mode = 'signIn'}, fetchFn = fetch){
  if(!apiKey || !email || !password) throw Error('کلید API، ایمیل و رمز Firebase را وارد کنید.');
  const endpoint = mode === 'signUp' ? 'accounts:signUp' : 'accounts:signInWithPassword';
  const res = await fetchFn('https://identitytoolkit.googleapis.com/v1/' + endpoint + '?key=' + encodeURIComponent(apiKey.trim()), {
   method: 'POST', headers: {'Content-Type': 'application/json'},
   body: JSON.stringify({email: email.trim(), password, returnSecureToken: true}),
   cache: 'no-store', credentials: 'omit'
  });
  const data = await res.json();
  if(!res.ok) throw Error('احراز هویت Firebase ناموفق بود: ' + (data?.error?.message || res.status));
  return {idToken: data.idToken, uid: data.localId};
 }
 async function uploadEncrypted({projectId, uid, idToken, encryptedText, expectedUpdateTime = ''}, fetchFn = fetch){
  if(!projectId || !uid || !idToken) throw Error('مشخصات پروژهٔ Firebase کامل نیست.');
  const url = 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(projectId.trim()) + '/databases/(default)/documents/sarmaye_plus_backups/' + encodeURIComponent(uid);
  // A missing generation authorizes creation only, never replacement.
  const condition = expectedUpdateTime
   ? 'currentDocument.updateTime=' + encodeURIComponent(expectedUpdateTime)
   : 'currentDocument.exists=false';
  const res = await fetchFn(url + '?' + condition, {
   method: 'PATCH',
   headers: {Authorization: 'Bearer ' + idToken, 'Content-Type': 'application/json'},
   body: JSON.stringify({fields: {payload: {stringValue: encryptedText}, updatedAt: {stringValue: new Date().toISOString()}}}),
   cache: 'no-store', credentials: 'omit'
  });
  const result = await res.json();
  if(!res.ok){
   if([409,412].includes(res.status) || ['ALREADY_EXISTS','FAILED_PRECONDITION','ABORTED'].includes(result?.error?.status))
    throw Error('تعارض نسخه در Firebase. ابتدا نسخهٔ محلی را جداگانه ذخیره و نسخهٔ ابری را بررسی کنید.');
   throw Error('ذخیره در Firestore ناموفق بود (' + res.status + ').');
  }
  if(!result?.updateTime) throw Error('نسخهٔ ذخیره‌شده تأیید نشد. پیش از تلاش دوباره وضعیت ابری را بررسی کنید.');
  return {at: Date.now(), updateTime: result.updateTime};
 }
 async function downloadVersion({projectId, uid, idToken}, fetchFn = fetch){
  const url = 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(projectId.trim()) + '/databases/(default)/documents/sarmaye_plus_backups/' + encodeURIComponent(uid);
  const res = await fetchFn(url, {
   headers: {Authorization: 'Bearer ' + idToken},
   cache: 'no-store', credentials: 'omit'
  });
  if(!res.ok) throw Error('خواندن پشتیبان از Firestore ناموفق بود (' + res.status + ').');
  const data = await res.json();
  const payload = data?.fields?.payload?.stringValue;
  if(!payload) throw Error('پشتیبان رمزدار در Firestore یافت نشد.');
  return {text:payload, updateTime:data.updateTime || ''};
 }
 async function downloadEncrypted(identity, fetchFn = fetch){
  return (await downloadVersion(identity, fetchFn)).text;
 }
 return {signIn, uploadEncrypted, downloadEncrypted, downloadVersion};
})();

// ---- 4. Browser UI Modals ----
function openExportModal(defaultMode = 'unified'){
 const opts = {
  unified: 'دفتر یکپارچه (همهٔ بخش‌ها)',
  finance: 'مالی، حساب‌ها و وام‌ها',
  exchange: 'صرافی و معاملات ارز',
  property: 'املاک، اجاره و چک‌ها',
  balances: 'ماندهٔ فعلی دارایی‌ها و بدهی‌ها'
 };
 show('خروجی اکسل (CSV با UTF-8 BOM)',
  '<p class="rt">فایل CSV سازگار با Excel و Google Sheets (با کدگذاری فارسی UTF-8 BOM) ساخته می‌شود.</p>' +
  select('csvMode', 'محتوای خروجی', opts, defaultMode) +
  '<div id="csvOut" class="mt"></div>' +
  '<button type="button" id="csvBuild" class="primary full mt">ساخت و دانلود فایل CSV</button>');
 $('#csvBuild').onclick = () => {
  try{
   const mode = modal.querySelector('[name=csvMode]').value;
   const text = buildCsv(all, mode);
   releaseFile();
   downloadUrl = URL.createObjectURL(new Blob([text], {type: 'text/csv;charset=utf-8'}));
   const d = B.localDay();
   const fname = 'Sarmaye-PLUS-' + mode + '-' + d.y + '-' + d.m + '-' + d.d + '.csv';
   $('#csvOut').innerHTML = '<a class="secondary full fileButton" href="' + downloadUrl + '" download="' + fname + '">دانلود ' + fname + '</a>';
   toast('فایل CSV آمادهٔ دانلود شد.');
  }catch(e){toast(e.message)}
 };
}

function openCloudBackup(){
 const ghKey = 'plus.cloud.gh.meta.1';
 const fbKey = 'plus.cloud.fb.meta.1';
 const readJson = k => {try{return JSON.parse(localStorage.getItem(k) || '{}') || {}}catch{return {}}};
 const writeJson = (k, v) => {try{localStorage.setItem(k, JSON.stringify(v))}catch{}};
 const ghMeta = readJson(ghKey), fbMeta = readJson(fbKey);
 // Only a successful upload or full restore advances this device's revision.
 const vaultId = () => vault.secured() ? Protection.envelope(device.getItem(vault.vaultKey)).pass.salt : key;
 const localId = vaultId();
 const rememberVersion = (projectId, uid, updateTime) =>
  writeJson(fbKey, {projectId, uid, localId:vaultId(), updateTime, lastAt:Date.now()});
 show('پشتیبان ابری · ارسال دستی',
  '<div class="preview scope245">'+Settings245.scope(vault.secured())+'</div><p class="rt">ارسال فقط با دکمهٔ بارگذاری انجام می‌شود. صندوق پیامک و تنظیم ورود منتقل نمی‌شوند.</p>'+
  '<p class="rt">تمام پشتیبان‌های ابری فقط با رمزگذاری AES-GCM روی دستگاه ساخته می‌شوند. توکن‌ها و رمزها روی دستگاه ذخیره نمی‌شوند.</p>' +
  '<details open class="mt"><summary>ارسال دستی به مخزن خصوصی GitHub</summary>' +
   '<label>نام مخزن خصوصی<input id="cgRepo" dir="ltr" placeholder="owner/repo" value="' + esc(ghMeta.repo || '') + '"></label>' +
   '<label>نام فایل پشتیبان<input id="cgPath" dir="ltr" value="' + esc(ghMeta.path || 'sarmaye-plus-backup.json') + '"></label>' +
   '<label>توکن دسترسی شخصی GitHub (فقط در حافظه)<input id="cgToken" type="password" dir="ltr" autocomplete="off"></label>' +
   '<label>رمز پشتیبان یا برنامه (برای ذخیره حداقل ۱۲ نویسه شامل حرف)<input id="cgPass" type="password" dir="ltr" autocomplete="off"></label>' +
   '<div class="actions"><button type="button" id="cgUpload" class="primary">آپلود رمزدار</button><button type="button" id="cgHistory" class="secondary">تاریخچه و بازیابی</button></div>' +
   '<small class="rt" id="ghStatus245">' + (ghMeta.lastAt ? 'آخرین ارسال به این مقصد · ' + fd(ghMeta.lastAt, {dateStyle: 'short', timeStyle: 'short'}) : 'ارسالی ثبت نشده است.') + '</small>' +
   '<div id="cgOut" class="mt"></div>' +
  '</details>' +
  '<details class="mt"><summary>پشتیبان ابری جایگزین (Firebase)</summary>' +
   '<label>Project ID<input id="cfProj" dir="ltr" value="' + esc(fbMeta.projectId || '') + '"></label>' +
   '<label>Web API Key<input id="cfKey" dir="ltr" value="' + esc(fbMeta.apiKey || '') + '"></label>' +
   '<label>Email<input id="cfEmail" dir="ltr" type="email" value="' + esc(fbMeta.email || '') + '"></label>' +
   '<label>رمز حساب Firebase<input id="cfFbPass" type="password" dir="ltr" autocomplete="off"></label>' +
   '<label>رمز پشتیبان یا برنامه (برای ذخیره حداقل ۱۲ نویسه شامل حرف)<input id="cfEncPass" type="password" dir="ltr" autocomplete="off"></label>' +
   '<div class="actions"><button type="button" id="cfUpload" class="primary">ذخیره در Firebase</button><button type="button" id="cfRestore" class="secondary">بازیابی از Firebase</button></div>' +
   '<div id="cfOut" class="mt"></div>' +
  '</details>');

 const updateTarget=()=>{
  const meta=readJson(ghKey);
  $('#ghStatus245').textContent=meta.lastAt&&meta.repo===$('#cgRepo').value.trim()&&meta.path===$('#cgPath').value.trim()?'آخرین ارسال به این مقصد · '+fd(meta.lastAt,{dateStyle:'short',timeStyle:'short'}):'ارسالی برای این مقصد ثبت نشده است.';
 };
 $('#cgRepo').oninput=$('#cgPath').oninput=updateTarget;
 $('#cgUpload').onclick = async () => {
  const repo = $('#cgRepo').value.trim(), path = $('#cgPath').value.trim(), token = $('#cgToken').value.trim(), pw = $('#cgPass').value;
  const out = $('#cgOut');
  if(!repo || !token || pw.trim().length < 4) return out.innerHTML = '<p class="neg">مخزن، توکن و رمز متنی پشتیبان را وارد کنید.</p>';
  out.textContent = 'در حال رمزگذاری و آپلود…';
  try{
   const encryptedText = vault.secured() ? await vault.exportAll(pw) : await Protection.exportFile(pw, record.events, blank, record.transfer);
   const meta = readJson(ghKey);
   const res = await githubCloud.uploadEncrypted({repo, path, token, encryptedText, expectedSha: meta.repo === repo && meta.path === path ? meta.sha : ''});
   writeJson(ghKey, {...meta,repo,path,sha:res.sha,lastAt:res.at});
   if(out.isConnected)updateTarget();
   out.innerHTML = '<p class="pos">آپلود رمزدار با موفقیت انجام شد.</p>';
   toast('پشتیبان GitHub ذخیره شد.');
  }catch(err){out.innerHTML = '<p class="neg">' + esc(err.message) + '</p>'}
 };
 $('#cgHistory').onclick = async () => {
  const repo = $('#cgRepo').value.trim(), path = $('#cgPath').value.trim(), token = $('#cgToken').value.trim(), pw = $('#cgPass').value;
  const out = $('#cgOut');
  if(!repo || !token) return out.innerHTML = '<p class="neg">مخزن و توکن را وارد کنید.</p>';
  out.textContent = 'در حال دریافت تاریخچه…';
  try{
   const list = await githubCloud.listHistory({repo, path, token});
   if(!list.length){out.textContent = 'هنوز نسخه‌ای در تاریخچه نیست.'; return}
   out.innerHTML = list.map(c => '<div class="preview between"><div><b>' + esc(c.date.slice(0, 16).replace('T', ' ')) + '</b><small class="captionLine">' + esc(c.message.slice(0, 48)) + '</small></div><button type="button" class="secondary" data-gh-ref="' + esc(c.sha) + '">بررسی و بازیابی</button></div>').join('');
   out.querySelectorAll('[data-gh-ref]').forEach(btn => btn.onclick = async () => {
    if(pw.trim().length < 4) return toast('ابتدا پین یا رمز پشتیبان را وارد کنید.');
    try{
     const text = await githubCloud.downloadAtRef({repo, path, token, ref: btn.dataset.ghRef});
     const parsed = JSON.parse(text);
     if(Protection.isJournal(parsed?.format)) return await recoverDevice(text, pw, () => !studioLocked && modal.open);
     const d = await Protection.importFile(pw, text);
     if(d.kind === 'plus') return restorePlus(d);
     reviewRestore(d.events, d.savedAt, 'نسخهٔ GitHub');
    }catch(err){toast(err.message || 'رمز نادرست یا فایل نامعتبر است.')}
   });
  }catch(err){out.innerHTML = '<p class="neg">' + esc(err.message) + '</p>'}
 };
 $('#cfUpload').onclick = async () => {
  const projectId = $('#cfProj').value.trim(), apiKey = $('#cfKey').value.trim(), email = $('#cfEmail').value.trim(), fbPass = $('#cfFbPass').value, pw = $('#cfEncPass').value;
  const out = $('#cfOut');
  if(!projectId || !apiKey || !email || !fbPass || pw.trim().length < 4) return out.innerHTML = '<p class="neg">تمام فیلدها را کامل کنید.</p>';
  const acknowledged = {...fbMeta};
  out.textContent = 'در حال اتصال و ذخیره…';
  try{
   Protection.requireBackupPassword(pw);
   const auth = await firebaseCloud.signIn({apiKey, email, password: fbPass});
   const encryptedText = vault.secured() ? await vault.exportAll(pw) : await Protection.exportFile(pw, record.events, blank, record.transfer);
   if(!out.isConnected || studioLocked || localId !== vaultId())return;
   const same = acknowledged.projectId === projectId && acknowledged.uid === auth.uid && acknowledged.localId === localId;
   const saved = await firebaseCloud.uploadEncrypted({projectId, uid:auth.uid, idToken:auth.idToken,
    encryptedText, expectedUpdateTime:same ? acknowledged.updateTime : ''});
   if(!out.isConnected || studioLocked || localId !== vaultId())return;
   rememberVersion(projectId, auth.uid, saved.updateTime);
   Object.assign(fbMeta, {projectId, uid:auth.uid, localId, updateTime:saved.updateTime});
   out.innerHTML = '<p class="pos">پشتیبان رمزدار در Firebase ذخیره شد.</p>';
  }catch(err){out.innerHTML = '<p class="neg">' + esc(err.message) + '</p>'}
 };
 $('#cfRestore').onclick = async () => {
  const projectId = $('#cfProj').value.trim(), apiKey = $('#cfKey').value.trim(), email = $('#cfEmail').value.trim(), fbPass = $('#cfFbPass').value, pw = $('#cfEncPass').value;
  const out = $('#cfOut');
  if(!projectId || !apiKey || !email || !fbPass || pw.trim().length < 4) return out.innerHTML = '<p class="neg">تمام فیلدها را کامل کنید.</p>';
  out.textContent = 'در حال دریافت و بررسی…';
  try{
   const auth = await firebaseCloud.signIn({apiKey, email, password: fbPass});
   const {text,updateTime} = await firebaseCloud.downloadVersion({projectId, uid: auth.uid, idToken: auth.idToken});
   const parsed = JSON.parse(text);
   if(Protection.isJournal(parsed?.format)) return await recoverDevice(text, pw, () => !studioLocked && out.isConnected,
    () => rememberVersion(projectId, auth.uid, updateTime));
   const d = await Protection.importFile(pw, text);
   if(d.kind === 'plus') return restorePlus(d);
   reviewRestore(d.events, d.savedAt, 'نسخهٔ Firebase');
  }catch(err){out.innerHTML = '<p class="neg">' + esc(err.message) + '</p>'}
 };
}

return {buildCsv,joinCsv,githubCloud,firebaseCloud,openExportModal,openCloudBackup};
})();
if(typeof module !== 'undefined') module.exports = Shared;
