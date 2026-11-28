const fs = require('node:fs');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { performance } = require('node:perf_hooks');

const [file, topic, out, room = 'PRACTICE'] = process.argv.slice(2);
const solve = require(file);
const examples = require('./tasks.json')[topic].tests;
const start = performance.now();
let passed = 0;
for (const [index, example] of examples.entries()) {
  const hash = createHash('sha256').update(room + ':' + index).digest();
  const n = hash.readInt32BE(0);
  const word = Array.from(hash, byte => String.fromCharCode(97 + byte % 25)).join('');
  const repeated = index % 2 === 0;
  const hidden = topic === 'arrays'
    ? { input: repeated ? [n, n+1, n+2, n+1, n] : [n, n+2, n-2], expected: repeated ? n+1 : null }
    : { input: [word, repeated ? [...word].reverse().join('') : word.slice(1)+'z'], expected: repeated };
  try {
    for (const test of [example, hidden]) {
      assert.deepStrictEqual(solve(structuredClone(test.input)), test.expected);
    }
    passed++;
    console.log('PASS ' + (index + 1));
  } catch {
    console.log('FAIL ' + (index + 1));
  }
}
fs.writeFileSync(out, JSON.stringify({passed, runtime: performance.now() - start}));
