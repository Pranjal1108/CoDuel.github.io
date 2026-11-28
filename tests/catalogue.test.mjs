import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';

const tasks = JSON.parse(fs.readFileSync('extension/tasks.json', 'utf8'));
for (const language of ['java', 'sql']) {
  test(language + ' catalogue solutions pass and constant answers fail', t => {
    const compiler = process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME,'bin','javac') : 'javac';
    if (language === 'java' && spawnSync(compiler,['-version'],{timeout:10000}).status !== 0) {
      t.skip('Requires a JDK');
      return;
    }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(),'coduel-catalogue-'));
    try {
      for (const [id, task] of Object.entries(tasks).filter(([, task]) => task.language === language)) {
        const file = path.join(dir, language === 'java' ? 'Solution.java' : 'solution.sql');
        const output = path.join(dir,'result.json');
        const constant = language === 'java' ? 'class Solution { static int solve(int[] a){return 123456;} }' : 'SELECT 123456;';
        for (const [source, expected] of [[task.reference,8], [constant,0]]) {
          fs.writeFileSync(file, source);
          const result = spawnSync(process.execPath, ['extension/numeric-runner.cjs',file,id,output,'ABCD1234'],{encoding:'utf8',timeout:45000});
          assert.equal(result.status, 0, id + ': ' + result.stderr);
          assert.equal(JSON.parse(fs.readFileSync(output)).passed, expected, id);
        }
      }
    } finally {
      fs.rmSync(dir, {recursive:true,force:true});
    }
  });
}
