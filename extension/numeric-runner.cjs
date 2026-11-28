const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {spawnSync} = require('node:child_process');
const tasks = require('./tasks.json');

const [file, topic, output, room = 'PRACTICE'] = process.argv.slice(2);
const task = tasks[topic];
const start = performance.now();
const groups = task.tests.map((example, index) => {
  const bytes = createHash('sha256').update([room, topic, index].join(':')).digest();
  const input = Array.from(bytes, value => (value % 19) - 9);
  return [example, {input}];
});

function gradeSql() {
  const {DatabaseSync} = require('node:sqlite');
  const source = fs.readFileSync(file, 'utf8');
  return groups.filter((group, index) => {
    const correct = group.every(test => {
      const db = new DatabaseSync(':memory:');
      try {
        db.exec('CREATE TABLE readings(value INTEGER NOT NULL)');
        const insert = db.prepare('INSERT INTO readings VALUES (?)');
        for (const value of test.input) insert.run(value);
        db.exec('PRAGMA query_only=ON');
        const expected = 'expected' in test ? test.expected : Object.values(db.prepare(task.reference).get())[0];
        const statement = db.prepare(source);
        if (statement.columns().length !== 1) return false;
        const rows = statement.all();
        return rows.length === 1 && Object.values(rows[0])[0] === expected;
      } catch {
        return false;
      } finally {
        db.close();
      }
    });
    console.log((correct ? 'PASS ' : 'FAIL ') + (index + 1));
    return correct;
  }).length;
}

function gradeJava() {
  const dir = path.dirname(file);
  const checks = groups.map(group => group.map(test => {
    const array = 'new int[]{' + test.input.join(',') + '}';
    const expected = 'expected' in test ? test.expected : 'Reference.solve(' + array + ')';
    return 'check(' + array + ', ' + expected + ')';
  }).join(' && '));
  const harness = [
    task.reference.replace('class Solution', 'class Reference'),
    'class Judge {',
    'static boolean check(int[] a, int expected) { try { return Solution.solve(a) == expected; } catch (RuntimeException e) { return false; } }',
    'public static void main(String[] args) throws Exception { int score=0;',
    ...checks.map((expr, i) => 'if (' + expr + ') { score++; System.out.println("PASS ' + (i+1) + '"); } else System.out.println("FAIL ' + (i+1) + '");'),
    'java.nio.file.Files.writeString(java.nio.file.Path.of(args[0]), Integer.toString(score)); }}'
  ].join('\n');
  fs.writeFileSync(path.join(dir,'Judge.java'), harness);
  function run(command, args) {
    const exe = process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME,'bin',command + (process.platform === 'win32' ? '.exe' : '')) : command;
    const child = spawnSync(exe, args, {cwd:dir, encoding:'utf8', timeout:command === 'javac' ? 30000 : 10000, windowsHide:true});
    if (child.error) throw child.error;
    if (child.status !== 0) throw new Error(child.stderr || command + ' failed');
    process.stdout.write(child.stdout);
  }
  const scoreFile = path.join(dir,'java-score.txt');
  run('javac',['-encoding','UTF-8','Solution.java','Judge.java']);
  run('java',['-cp',dir,'Judge',scoreFile]);
  return Number(fs.readFileSync(scoreFile,'utf8'));
}

const passed = task.language === 'java' ? gradeJava() : gradeSql();
fs.writeFileSync(output, JSON.stringify({passed, runtime:performance.now()-start}));
