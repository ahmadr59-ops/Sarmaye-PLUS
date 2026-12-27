const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('SMS parsing uses synthetic templates only, without long literal bank identifiers', () => {
  const sources = fs.readdirSync(__dirname).filter(name => name.endsWith('iranian-sms.test.cjs'));
  assert.equal(sources.length, 1);
  const source = fs.readFileSync(path.join(__dirname, sources[0]), 'utf8');
  assert.equal(/screenshot|real-world|(?:\d){9,}/i.test(source), false);
  assert.equal(sources[0], 'synthetic-iranian-sms.test.cjs');
});
