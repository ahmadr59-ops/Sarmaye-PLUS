'use strict';
const test = require('node:test');
const a = require('node:assert/strict');
const B = require('../book');
const P = require('../protection');
const {journalStore} = require('../storage');

const key = 'studio.practice.2';
const pw = 'StrongTestPass!23';
const bank = {id: 'b1', name: 'بانک تست', kind: 'newAccount', amount: 1500000, at: Date.now() - 1000};

function memStorage() {
  const map = new Map();
  const bio = new Map();
  return {
    map,
    bio,
    getItem: k => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: k => map.delete(k),
    putBioKey: async (id, k) => { bio.set(id, k); },
    getBioKey: async id => bio.get(id) ?? null,
    clearBioKeys: async (keep = '') => {
      for (const k of [...bio.keys()]) if (k !== keep) bio.delete(k);
    }
  };
}

function installWebAuthnMock(t, {prf = true, uv = true, ua = 'Mozilla/5.0 Chrome/130.0'} = {}) {
  const rawId = new Uint8Array([10, 20, 30, 40, 50, 60, 70, 80]);
  const prfSecret = new Uint8Array(32).map((_, i) => (i * 7 + 3) & 0xff);
  const authData = new Uint8Array(37);
  authData[32] = uv ? 5 : 1; // bit 0 = UP, bit 2 = UV
  const calls = [];
  const origPKC = globalThis.PublicKeyCredential;
  const origCreds = Object.getOwnPropertyDescriptor(globalThis.navigator, 'credentials');
  const origUA = Object.getOwnPropertyDescriptor(globalThis.navigator, 'userAgent');

  globalThis.PublicKeyCredential = class {};
  Object.defineProperty(globalThis.navigator, 'userAgent', {configurable: true, value: ua});
  Object.defineProperty(globalThis.navigator, 'credentials', {
    configurable: true,
    value: {
      create: async opts => {
        calls.push({op: 'create', opts, tick: 0});
        return {
          rawId: rawId.buffer.slice(0),
          response: {
            getTransports: () => ['internal', 'hybrid'],
            getAuthenticatorData: () => authData.buffer.slice(0)
          },
          getClientExtensionResults: () => prf ? {prf: {enabled: true, results: {first: prfSecret.buffer.slice(0)}}} : {}
        };
      },
      get: async opts => {
        calls.push({op: 'get', opts, tick: 0});
        return {
          rawId: rawId.buffer.slice(0),
          response: {authenticatorData: authData.buffer.slice(0)},
          getClientExtensionResults: () => prf ? {prf: {results: {first: prfSecret.buffer.slice(0)}}} : {}
        };
      }
    }
  });
  t.after(() => {
    globalThis.PublicKeyCredential = origPKC;
    if (origCreds) Object.defineProperty(globalThis.navigator, 'credentials', origCreds);
    else delete globalThis.navigator.credentials;
    if (origUA) Object.defineProperty(globalThis.navigator, 'userAgent', origUA);
    else delete globalThis.navigator.userAgent;
  });
  return calls;
}

test('Tier 1 PRF: 1-scan synchronous gesture enrollment, unlock, UV guard, and backup omits bio', async t => {
  const calls = installWebAuthnMock(t, {prf: true, uv: true});
  const s = memStorage();
  const vault = journalStore(s, P, B);
  await vault.enable(pw, key, null, {events: [bank]});
  a.equal(await vault.verify(pw), true);
  await a.rejects(() => vault.verify('WrongPass!9999'));

  // Must invoke navigator.credentials.create synchronously on tick 0 (no prior await)
  const pairPromise = vault.pairDevice();
  a.equal(calls.length, 1);
  a.equal(calls[0].op, 'create');
  const mode = await pairPromise;
  a.equal(mode, 'prf');
  a.equal(vault.bioMode(), 'prf');
  a.equal(s.bio.size, 0);
  a.deepEqual(calls[0].opts.publicKey.rp.name, 'Sarmaye PLUS');

  // Backup must never include biometric binding
  const exported = await vault.exportAll(pw);
  a.equal(JSON.parse(exported).bio, null);

  // Must invoke navigator.credentials.get synchronously on tick 0
  vault.drop();
  const enterPromise = vault.enter(null);
  a.equal(calls.length, 2);
  a.equal(calls[1].op, 'get');
  await enterPromise;
  a.equal(JSON.parse(vault.current(key)).events.length, 1);

  // UV flag missing must reject
  installWebAuthnMock(t, {prf: true, uv: false});
  vault.drop();
  await a.rejects(() => vault.enter(null));
});

test('D09 non-PRF registration fails closed, with password fallback and no stored secret', async t => {
  const calls = installWebAuthnMock(t, {prf: false});
  const s = memStorage();
  const vault = journalStore(s, P, B);
  await vault.enable(pw, key, null, {events: [bank]});
  const original = s.getItem(vault.vaultKey);
  const registration = vault.pairDevice();
  a.equal(calls.length, 1);
  await a.rejects(registration, /PRF/);
  a.equal(s.bio.size, 0);
  a.equal(s.getItem(vault.vaultKey) === original, true);
  vault.drop();
  await vault.enter(pw);
  a.equal(JSON.parse(vault.current(key)).events.length, 1);
});

test('D09 WebKit also requests PRF and persists no local wrapping secret', async t => {
  const calls = installWebAuthnMock(t, {ua: 'iPhone AppleWebKit/605.1.15 Safari/604.1'});
  const s = memStorage();
  const vault = journalStore(s, P, B);
  await vault.enable(pw, key, null, {events: [bank]});
  a.equal(await vault.pairDevice(), 'prf');
  a.ok(calls[0].opts.publicKey.extensions.prf);
  a.equal(s.bio.size, 0);
  for (let i=0; i<3; i++) {
    const fresh = journalStore(s, P, B);
    await fresh.enter(null);
    a.deepEqual(JSON.parse(fresh.current(key)).events, [bank]);
  }
  await vault.change('remove', pw, null);
  a.equal(vault.paired(), false);
});

test('D09 legacy device records require password and retire after verified login only', async t => {
  installWebAuthnMock(t);
  for (const version of [1, 2]) {
    const s = memStorage();
    const vault = journalStore(s, P, B);
    await vault.enable(pw, key, null, {events: [bank]});
    const env = JSON.parse(s.getItem(vault.vaultKey));
    env.bio = {id: 'legacy', mode: 'idb', v: version};
    s.bio.set('legacy', crypto.randomUUID());
    s.setItem(vault.vaultKey, JSON.stringify(env));
    vault.drop();
    a.equal(vault.paired(), false);
    await a.rejects(vault.enter(null));
    await a.rejects(vault.enter('wrong pass'));
    a.equal(s.bio.size, 1);
    await vault.enter(pw);
    a.equal(s.bio.size, 0);
    a.equal(JSON.parse(s.getItem(vault.vaultKey)).bio, null);
    a.deepEqual(JSON.parse(vault.current(key)).events, [bank]);
    await vault.pairDevice();
    await vault.replaceAll(pw, {'studio.sandbox.1': JSON.stringify({events: []}), [key]: vault.current(key)});
    a.equal(vault.paired(), false);
  }
});

test('Numeric 4-8 digit PIN normalizes Persian, Arabic, and English digits identically', async () => {
  a.equal(P.isPin('۱۲۳۴'), true);
  a.equal(P.isPin('١٢٣٤٥٦'), true);
  a.equal(P.isPin('12345678'), true);
  a.equal(P.isPin('123'), false);
  a.equal(P.isPin('abcd'), false);

  const s = memStorage();
  const vault = journalStore(s, P, B);
  await vault.enable('۱۲۳۴', key, null, {events: [bank]});
  vault.drop();
  await vault.enter('1234');
  a.equal(JSON.parse(vault.current(key)).events.length, 1);
  vault.drop();
  await vault.enter('١٢٣٤');
  a.equal(JSON.parse(vault.current(key)).events.length, 1);
  vault.drop();
  await a.rejects(() => vault.enter('9999'));
});

test('Legacy envelope without bio.mode unlocks cleanly via PRF backward compatibility', async t => {
  const calls = installWebAuthnMock(t, {prf: true, uv: true});
  const s = memStorage();
  const vault = journalStore(s, P, B);
  await vault.enable(pw, key, null, {events: [bank]});
  await vault.pairDevice();

  // Strip mode to simulate a v21.3 legacy envelope
  const env = JSON.parse(s.getItem(vault.vaultKey));
  delete env.bio.mode;
  s.setItem(vault.vaultKey, JSON.stringify(env));

  vault.drop();
  a.equal(vault.bioMode(), 'prf');
  await vault.enter(null);
  a.equal(JSON.parse(vault.current(key)).events.length, 1);
  a.equal(calls.at(-1).op, 'get');
});
