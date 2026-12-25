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

test('Tier 2 IDB fallback (no-PRF): pure Base64 string secret, unlock, password rotation & remove cleanup', async t => {
  const calls = installWebAuthnMock(t, {prf: false, uv: true});
  const s = memStorage();
  const vault = journalStore(s, P, B);
  await vault.enable(pw, key, null, {events: [bank]});

  const pairPromise = vault.pairDevice();
  a.equal(calls.length, 1);
  a.equal(calls[0].op, 'create');
  const mode = await pairPromise;
  a.equal(mode, 'idb');
  a.equal(vault.bioMode(), 'idb');
  a.equal(vault.needsBioUpgrade(), false);
  a.equal(s.bio.size, 1);
  const storedSecret = [...s.bio.values()][0];
  a.equal(typeof storedSecret, 'string');
  a.equal(Buffer.from(storedSecret, 'base64').length, 32);
  a.equal(calls[0].opts.publicKey.authenticatorSelection.residentKey, 'required');
  a.equal(calls[0].opts.publicKey.authenticatorSelection.requireResidentKey, true);

  // Backup omits bio
  a.equal(JSON.parse(await vault.exportAll(pw)).bio, null);

  // Unlock works on tick 0 with string device secret and internal-only transport
  vault.drop();
  const enterPromise = vault.enter(null);
  a.equal(calls.length, 2);
  a.equal(calls[1].op, 'get');
  a.deepEqual(calls[1].opts.publicKey.allowCredentials[0].transports, ['internal']);
  await enterPromise;
  a.equal(JSON.parse(vault.current(key)).events[0].id, 'b1');

  // Password rotation clears old bioKeys from device store
  await vault.change('password', pw, 'NewStrongPass!45');
  a.equal(s.bio.size, 0);

  // Missing device key gives clear Persian error
  vault.drop();
  await a.rejects(() => vault.enter(null), /یافت نشد/);

  // Re-pair and remove clears both envelope bio and IDB key
  await vault.enter('NewStrongPass!45');
  a.equal(await vault.pairDevice(), 'idb');
  a.equal(s.bio.size, 1);
  await vault.change('remove', 'NewStrongPass!45', null);
  a.equal(vault.paired(), false);
  a.equal(s.bio.size, 0);
});

test('iPhone WebKit UA skips PRF on create, uses pure Base64 secret, and unlocks repeatedly across fresh instances', async t => {
  const iosUA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Mobile/15E148 Safari/604.1';
  const calls = installWebAuthnMock(t, {prf: true, uv: true, ua: iosUA});
  const s = memStorage();
  const vault = journalStore(s, P, B);
  await vault.enable(pw, key, null, {events: [bank]});

  const mode = await vault.pairDevice();
  a.equal(mode, 'idb');
  a.equal(calls[0].opts.publicKey.extensions, undefined);
  a.equal(calls[0].opts.publicKey.authenticatorSelection.residentKey, 'required');
  a.equal(calls[0].opts.publicKey.authenticatorSelection.requireResidentKey, true);
  a.equal(typeof [...s.bio.values()][0], 'string');

  // Simulate 3 cold PWA restarts using brand-new journalStore instances sharing the same storage
  for (let i = 0; i < 3; i++) {
    const fresh = journalStore(s, P, B);
    await fresh.enter(null);
    a.equal(JSON.parse(fresh.current(key)).events[0].id, 'b1');
    a.deepEqual(calls.at(-1).opts.publicKey.allowCredentials[0].transports, ['internal']);
  }
});

test('Legacy v1 idb bio triggers needsBioUpgrade and still unlocks if CryptoKey is valid; replaceAll preserves v2 Face ID', async t => {
  const calls = installWebAuthnMock(t, {prf: false, uv: true});
  const s = memStorage();
  const vault = journalStore(s, P, B);
  await vault.enable(pw, key, null, {events: [bank]});
  await vault.pairDevice();

  // replaceAll rebinds existing v2 string-based bio seamlessly
  const backup = {'studio.sandbox.1': JSON.stringify({events: []}), [key]: JSON.stringify({events: [bank, {id: 'e2', kind: 'expense', account: 'b1', amount: 50000, at: Date.now()}]})};
  await vault.replaceAll(pw, backup);
  a.equal(vault.paired(), true);
  a.equal(vault.needsBioUpgrade(), false);
  vault.drop();
  await vault.enter(null);
  a.equal(JSON.parse(vault.current(key)).events.length, 2);

  // Simulate legacy v1 CryptoKey envelope (no v: 2)
  const env = JSON.parse(s.getItem(vault.vaultKey));
  delete env.bio.v;
  const legacyKey = await crypto.subtle.generateKey({name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const reopened = await P.unlock(pw, JSON.stringify(env));
  const ct = await crypto.subtle.encrypt({name: 'AES-GCM', iv, additionalData: new TextEncoder().encode('studio-device-1')}, legacyKey, new TextEncoder().encode(JSON.stringify(reopened.session.secret)));
  env.bio.box = {iv: Buffer.from(iv).toString('base64'), ct: Buffer.from(ct).toString('base64')};
  s.bio.set(env.bio.id, legacyKey);
  s.setItem(vault.vaultKey, JSON.stringify(env));

  const legacyVault = journalStore(s, P, B);
  a.equal(legacyVault.needsBioUpgrade(), true);
  await legacyVault.enter(null);
  a.equal(JSON.parse(legacyVault.current(key)).events.length, 2);
  a.equal(calls.at(-1).op, 'get');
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
