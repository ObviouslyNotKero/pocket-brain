type Run = { status: number | null; stdout: string; stderr: string };
type Options = { cwd: string; env: Record<string, string | undefined>; encoding?: 'utf8'; input?: string };
type Fs = {
  mkdirSync: (path: string, options: { recursive: true }) => void;
  mkdtempSync: (prefix: string) => string;
  rmSync: (path: string, options: { recursive: true; force: true }) => void;
  writeFileSync: (path: string, text: string) => void;
};

const { spawnSync }: { spawnSync: (cmd: string, args: string[], options: Options) => Run } = jest.requireActual('child_process');
const { mkdirSync, mkdtempSync, rmSync, writeFileSync }: Fs = jest.requireActual('fs');
const { tmpdir }: { tmpdir: () => string } = jest.requireActual('os');
const { dirname, join }: { dirname: (path: string) => string; join: (...parts: string[]) => string } = jest.requireActual('path');
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const repos: string[] = [];

afterEach(() => {
  repos.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true }));
});

const repo = (files: Record<string, string>, untracked: Record<string, string> = {}) => {
  const dir = mkdtempSync(join(tmpdir(), 'scan-'));
  repos.push(dir);
  spawnSync('git', ['init', '-q'], { cwd: dir, env });
  const put = (all: Record<string, string>) =>
    Object.entries(all).forEach(([name, text]) => {
      mkdirSync(dirname(join(dir, name)), { recursive: true });
      writeFileSync(join(dir, name), text);
    });
  put(files);
  spawnSync('git', ['add', '-A'], { cwd: dir, env });
  put(untracked);
  return dir;
};

const scan = (dir: string, args: string[] = [], input = '') => {
  const script = join(dirname(expect.getState().testPath ?? ''), '..', '..', 'scripts', 'scan-personal.sh');
  const run = spawnSync('bash', [script, ...args], { cwd: dir, env, encoding: 'utf8', input });
  return { code: run.status, out: `${run.stdout}${run.stderr}` };
};

const git = (dir: string, args: string[]) =>
  spawnSync('git', ['-c', 'user.name=Test', '-c', `user.email=${['test', 'example.com'].join('@')}`, ...args], { cwd: dir, env, encoding: 'utf8' }).stdout.trim();

const commit = (dir: string, files: Record<string, string>) => {
  Object.entries(files).forEach(([name, text]) => {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  });
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '--allow-empty', '-m', 'change']);
  return git(dir, ['rev-parse', 'HEAD']);
};

const zero = '0'.repeat(40);
const pushed = (dir: string, refs: { local: string; remote: string }[]) =>
  scan(dir, ['--pushed'], refs.map(({ local, remote }) => `refs/heads/main ${local} refs/heads/main ${remote}\n`).join(''));

const email = ['someone', 'company.org'].join('@');

test('a clean repo passes', () => {
  const dir = repo({
    'src/app.ts': 'export const answer = 42;\nconst key = "EXPO_PUBLIC_DAY_LOG_SHEET_ID";\nrequestForegroundPermissionsAsync();\n',
    'docs/links.md': 'See https://example.com/Terms-of-Service-for-Partners-0123456789abcdef0123456789abcdef\n',
    'app.json': '{ "projectId": "9795aa6d-ac5e-4bd8-9fda-d452437d7104" }\n',
    'NOTES.md': `Co-Authored-By: Claude <${['noreply', 'anthropic.com'].join('@')}>\nWrite to ${['user', 'example.com'].join('@')}\n`,
  });
  expect(scan(dir).code).toBe(0);
});

test('an email address fails with its file and line', () => {
  const dir = repo({ 'docs/notes.md': `first line\nmail ${email} here\n` });
  const { code, out } = scan(dir);
  expect(code).toBe(1);
  expect(out).toContain('docs/notes.md:2');
});

test('a long Google-style ID fails', () => {
  const id = `1${'aB3_'.repeat(10)}xYz`;
  expect(id).toHaveLength(44);
  const dir = repo({ 'src/ids.ts': `export const sheet = '${id}';\n` });
  const { code, out } = scan(dir);
  expect(code).toBe(1);
  expect(out).toContain('src/ids.ts:1');
});

test('an OAuth client ID fails', () => {
  const id = `123456789012-${'abc123'.repeat(5)}.apps.googleusercontent.com`;
  const dir = repo({ '.env.example': `EXPO_PUBLIC_CLIENT=\nOTHER=${id}\n` });
  const { code, out } = scan(dir);
  expect(code).toBe(1);
  expect(out).toContain('.env.example:2');
});

test('a word from .personal-words fails whatever its case', () => {
  const words = '# words kept off git\n\nZebrafinch\n';
  const dir = repo({ 'src/birds.ts': 'const a = 1;\nconst b = "the zebrafinch sings";\n' }, { '.personal-words': words });
  const { code, out } = scan(dir);
  expect(code).toBe(1);
  expect(out).toContain('src/birds.ts:2');
});

test('.personal-words matches whole words only and ignores comments and blank lines', () => {
  const dir = repo({ 'src/notes.ts': 'const words = "kept off git";\nconst bird = "zebrafinch";\n' }, { '.personal-words': '# words kept off git\n\nfinch\n' });
  expect(scan(dir).code).toBe(0);
});

test('lock files, node_modules and assets are skipped', () => {
  const id = `1${'aB3_'.repeat(10)}xYz`;
  const dir = repo({
    'package-lock.json': `{ "author": "${email}", "integrity": "${id}" }\n`,
    'node_modules/pkg/index.js': `module.exports = '${email}';\n`,
    'assets/notes.txt': `${email}\n`,
  });
  expect(scan(dir).code).toBe(0);
});

test('an email added in one pushed commit and removed in a later one fails with its file and commit', () => {
  const dir = repo({});
  const base = commit(dir, { 'docs/notes.md': 'first line\n' });
  const added = commit(dir, { 'docs/notes.md': `first line\nmail ${email} here\n` });
  const head = commit(dir, { 'docs/notes.md': 'first line\n' });
  const { code, out } = pushed(dir, [{ local: head, remote: base }]);
  expect(code).toBe(1);
  expect(out).toContain('docs/notes.md:2');
  expect(out).toContain(added.slice(0, 7));
});

test('a clean push range passes even when uncommitted files hold personal data', () => {
  const dir = repo({});
  const base = commit(dir, { 'src/app.ts': 'export const a = 1;\n' });
  const head = commit(dir, { 'src/app.ts': 'export const a = 2;\n' });
  writeFileSync(join(dir, 'docs.md'), `${email}\n`);
  git(dir, ['add', 'docs.md']);
  expect(pushed(dir, [{ local: head, remote: base }]).code).toBe(0);
});

test('a new branch with no remote scans all its commits', () => {
  const dir = repo({});
  commit(dir, { 'docs/notes.md': `${email}\n` });
  const head = commit(dir, { 'docs/notes.md': 'clean\n' });
  const { code, out } = pushed(dir, [{ local: head, remote: zero }]);
  expect(code).toBe(1);
  expect(out).toContain('docs/notes.md:1');
});

test('a new branch skips commits already on a remote branch', () => {
  const dir = repo({});
  const old = commit(dir, { 'docs/notes.md': `${email}\n` });
  git(dir, ['update-ref', 'refs/remotes/origin/main', old]);
  const head = commit(dir, { 'docs/notes.md': 'clean\n' });
  expect(pushed(dir, [{ local: head, remote: zero }]).code).toBe(0);
});

test('a deleted ref is not scanned', () => {
  const dir = repo({});
  const old = commit(dir, { 'docs/notes.md': `${email}\n` });
  expect(pushed(dir, [{ local: zero, remote: old }]).code).toBe(0);
});

test('lock files, node_modules and assets are skipped in pushed commits', () => {
  const dir = repo({});
  const id = `1${'aB3_'.repeat(10)}xYz`;
  const head = commit(dir, {
    'package-lock.json': `{ "author": "${email}", "integrity": "${id}" }\n`,
    'node_modules/pkg/index.js': `module.exports = '${email}';\n`,
    'assets/notes.txt': `${email}\n`,
  });
  expect(pushed(dir, [{ local: head, remote: zero }]).code).toBe(0);
});

test('without --pushed the scan checks the tracked files and ignores refs on stdin', () => {
  const dir = repo({});
  const base = commit(dir, { 'src/app.ts': 'export const a = 1;\n' });
  writeFileSync(join(dir, 'docs.md'), `${email}\n`);
  git(dir, ['add', 'docs.md']);
  const { code, out } = scan(dir, [], `refs/heads/main ${base} refs/heads/main ${base}\n`);
  expect(code).toBe(1);
  expect(out).toContain('docs.md:1');
});
