import { test, expect, afterAll } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import loadConfig from '../.workspace/bun/dist/default/esm/index.js';

const ROOT = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'fnet-config-test-')));
afterAll(() => fs.rmSync(ROOT, { recursive: true, force: true }));

test('finds config in ./.fnet and parent ../.fnet, transfers env, and honors tags', async () => {
  const project = path.join(ROOT, 'project');
  const nested = path.join(project, 'sub');
  const fnetDir = path.join(project, '.fnet');
  fs.mkdirSync(nested, { recursive: true });
  fs.mkdirSync(fnetDir, { recursive: true });

  fs.writeFileSync(
    path.join(fnetDir, 'app.fnet.yml'),
    [
      'host: localhost',
      't::prod::host: prod.example.com',
      'env:',
      '  FNET_CONFIG_TEST_VAR: from-config',
    ].join('\n')
  );

  delete process.env.FNET_CONFIG_TEST_VAR;
  const loaded = await loadConfig({ name: 'app', dir: nested, tags: ['prod'] });
  expect(loaded.file).toBe(path.join(fnetDir, 'app.fnet.yml'));
  expect(loaded.data.host).toBe('prod.example.com');
  expect(loaded.config).toEqual(loaded.data);
  expect(loaded.raw).toContain('prod.example.com');
  expect(process.env.FNET_CONFIG_TEST_VAR).toBe('from-config');
  delete process.env.FNET_CONFIG_TEST_VAR;
});

test('loads direct file path without transferEnv, supports batch names, and respects optional', async () => {
  const directPath = path.join(ROOT, 'direct.yml');
  fs.writeFileSync(directPath, 'port: 8080\nenv:\n  FNET_CONFIG_NO_TRANSFER: skip\n');

  delete process.env.FNET_CONFIG_NO_TRANSFER;
  const direct = await loadConfig({ file: directPath, transferEnv: false });
  expect(direct.file).toBe(directPath);
  expect(direct.data.port).toBe(8080);
  expect(process.env.FNET_CONFIG_NO_TRANSFER).toBeUndefined();

  const missingDirect = await loadConfig({ file: path.join(ROOT, 'nope.yml'), optional: true });
  expect(missingDirect).toBeNull();

  await expect(loadConfig({ name: 'does-not-exist-anywhere-xyz', dir: ROOT })).rejects.toThrow(/Unable to find/);

  const batchDir = path.join(ROOT, 'batch');
  fs.mkdirSync(path.join(batchDir, '.fnet'), { recursive: true });
  fs.writeFileSync(path.join(batchDir, '.fnet', 'a.yml'), 'v: 1\n');
  fs.writeFileSync(path.join(batchDir, '.fnet', 'b.yml'), 'v: 2\n');
  const results = await loadConfig({ name: ['a', 'b'], dir: batchDir, transferEnv: false });
  expect(results.map((r) => r.data.v)).toEqual([1, 2]);
});

// Since 0.3.0: without rel, every folder above dir is looked at, up to the root, then ~/.fnet/.
function withHome(home, run) {
  const saved = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE };
  process.env.HOME = home;
  delete process.env.USERPROFILE;
  return Promise.resolve(run()).finally(() => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  });
}

test('climbs past three folders: a .fnet/ five levels up is found', async () => {
  const top = path.join(ROOT, 'climb');
  const deep = path.join(top, 'a', 'b', 'c', 'd', 'e');
  fs.mkdirSync(deep, { recursive: true });
  fs.mkdirSync(path.join(top, '.fnet'), { recursive: true });
  fs.writeFileSync(path.join(top, '.fnet', 'far.fnet'), 'from: top\n');

  const emptyHome = path.join(ROOT, 'home-empty');
  fs.mkdirSync(emptyHome, { recursive: true });
  await withHome(emptyHome, async () => {
    const loaded = await loadConfig({ name: 'far', dir: deep, transferEnv: false });
    expect(loaded.file).toBe(path.join(top, '.fnet', 'far.fnet'));
  });
});

test('the nearest .fnet/ wins, and a folder above wins over ~/.fnet/', async () => {
  const top = path.join(ROOT, 'near');
  const project = path.join(top, 'x', 'y', 'z', 'project');
  const workspace = path.join(project, '.workspace', 'bun');
  fs.mkdirSync(workspace, { recursive: true });
  fs.mkdirSync(path.join(top, '.fnet'), { recursive: true });
  fs.writeFileSync(path.join(top, '.fnet', 'npm.fnet'), 'from: top\n');

  const home = path.join(ROOT, 'home-near');
  fs.mkdirSync(path.join(home, '.fnet'), { recursive: true });
  fs.writeFileSync(path.join(home, '.fnet', 'npm.fnet'), 'from: home\n');

  await withHome(home, async () => {
    // Four levels below top's .fnet/ and two more inside the workspace: found above, not at home.
    expect((await loadConfig({ name: 'npm', dir: workspace, transferEnv: false })).data.from).toBe('top');

    fs.mkdirSync(path.join(project, '.fnet'), { recursive: true });
    fs.writeFileSync(path.join(project, '.fnet', 'npm.fnet'), 'from: project\n');
    expect((await loadConfig({ name: 'npm', dir: workspace, transferEnv: false })).data.from).toBe('project');
  });
});

test('falls back to ~/.fnet/ only, and lists the folders it looked in', async () => {
  const lone = path.join(ROOT, 'lone', 'p');
  fs.mkdirSync(lone, { recursive: true });
  const home = path.join(ROOT, 'home-only');
  fs.mkdirSync(path.join(home, '.fnet'), { recursive: true });
  fs.writeFileSync(path.join(home, '.fnet', 'only.yml'), 'from: home\n');

  await withHome(home, async () => {
    expect((await loadConfig({ name: 'only', dir: lone, transferEnv: false })).data.from).toBe('home');
    let message = '';
    try { await loadConfig({ name: 'nowhere-xyz', dir: lone }); } catch (e) { message = e.message; }
    expect(message).toContain("Unable to find 'nowhere-xyz'");
    expect(message).toContain(path.join(lone, '.fnet'));
    expect(message).toContain(path.join(home, '.fnet'));
  });
});

test('an explicit rel keeps the behaviour before 0.3.0', async () => {
  const top = path.join(ROOT, 'rel');
  const deep = path.join(top, 'a', 'b');
  fs.mkdirSync(deep, { recursive: true });
  fs.mkdirSync(path.join(top, '.fnet'), { recursive: true });
  fs.writeFileSync(path.join(top, '.fnet', 'r.yml'), 'v: 1\n');

  const home = path.join(ROOT, 'home-rel');
  fs.mkdirSync(home, { recursive: true });
  await withHome(home, async () => {
    // Only ./.fnet/ inside dir and home: the .fnet/ two levels up is not looked at.
    expect(await loadConfig({ name: 'r', dir: deep, rel: ['./.fnet/'], optional: true })).toBeUndefined();
    expect((await loadConfig({ name: 'r', dir: deep, rel: ['../../.fnet/'], transferEnv: false })).data.v).toBe(1);
  });
});

test('without HOME and USERPROFILE the operating system home is used', async () => {
  const saved = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE };
  delete process.env.HOME;
  delete process.env.USERPROFILE;
  try {
    const result = await loadConfig({ name: 'nowhere-xyz', dir: path.join(ROOT), optional: true });
    expect(result).toBeUndefined();
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v !== undefined) process.env[k] = v;
    }
  }
});

// Since 0.3.2: a .fnet/ in a shared folder (others may write, sticky bit: /tmp) is not read.
// A folder that is 0777 without the sticky bit (WSL /mnt/c, FAT) is read.
test('skips a .fnet/ in a shared folder (as /tmp), and names it when nothing is found', async () => {
  if (process.platform === 'win32') return;
  const sharedDir = path.join(ROOT, 'shared');
  const deep = path.join(sharedDir, 'u', 'v', 'w', 'x', 'project');
  fs.mkdirSync(deep, { recursive: true });
  fs.mkdirSync(path.join(sharedDir, '.fnet'), { recursive: true });
  fs.writeFileSync(path.join(sharedDir, '.fnet', 'planted.yml'), 'from: shared\n');

  const home = path.join(ROOT, 'home-shared');
  fs.mkdirSync(home, { recursive: true });
  await withHome(home, async () => {
    expect((await loadConfig({ name: 'planted', dir: deep, transferEnv: false })).data.from).toBe('shared');

    fs.chmodSync(sharedDir, 0o1777); // like /tmp
    try {
      expect(await loadConfig({ name: 'planted', dir: deep, optional: true })).toBeUndefined();
      let message = '';
      try { await loadConfig({ name: 'planted', dir: deep }); } catch (e) { message = e.message; }
      expect(message).toEndWith(`; not read, in a folder others may write into: ${path.join(sharedDir, '.fnet')}`);
      // An explicit rel reads as before 0.3.0, without this check.
      const rel = ['../../../../../.fnet/'];
      expect((await loadConfig({ name: 'planted', dir: deep, rel, transferEnv: false })).data.from).toBe('shared');
    } finally {
      fs.chmodSync(sharedDir, 0o755);
    }

    // 0777 without the sticky bit (WSL /mnt/c, FAT): read.
    fs.chmodSync(sharedDir, 0o777);
    fs.chmodSync(path.join(sharedDir, '.fnet'), 0o777);
    try {
      expect((await loadConfig({ name: 'planted', dir: deep, transferEnv: false })).data.from).toBe('shared');
    } finally {
      fs.chmodSync(path.join(sharedDir, '.fnet'), 0o755);
      fs.chmodSync(sharedDir, 0o755);
    }
  });
});
