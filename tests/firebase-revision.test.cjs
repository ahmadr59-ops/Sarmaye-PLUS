const test = require('node:test');
const assert = require('node:assert/strict');
const cloud = require('../shared').firebaseCloud;

test('D08 create once and compare Firestore updateTime on every later write', async () => {
  const identity = {projectId:'demo', uid:'user', idToken:crypto.randomUUID()};
  const versions = ['2026-12-26T01:02:03.123456Z', '2026-12-26T01:02:04.123456Z'];
  let current = null;
  let index = 0;
  async function mock(url, options) {
    if (options.method !== 'PATCH') return Response.json(current);
    const params = new URL(url).searchParams;
    if (current ? params.get('currentDocument.updateTime') !== current.updateTime :
      params.get('currentDocument.exists') !== 'false') {
      return Response.json({error:{status:'FAILED_PRECONDITION'}}, {status:400});
    }
    current = {...JSON.parse(options.body), updateTime:versions[index++]};
    return Response.json(current);
  }
  const save = (encryptedText,expectedUpdateTime) =>
    cloud.uploadEncrypted({...identity,encryptedText,expectedUpdateTime},mock);
  const a = await save('initial');
  assert.equal(a.updateTime, versions[0]);
  await assert.rejects(save('unknown writer'), /تعارض/);
  const b = await save('newer', a.updateTime);
  assert.equal(b.updateTime, versions[1]);
  await assert.rejects(save('older', a.updateTime), /تعارض/);
  assert.equal(await cloud.downloadEncrypted(identity,mock), 'newer');
  assert.deepEqual(await cloud.downloadVersion(identity,mock), {text:'newer',updateTime:versions[1]});
  await assert.rejects(cloud.uploadEncrypted({...identity,encryptedText:'invalid'},async()=>Response.json({})));
});
