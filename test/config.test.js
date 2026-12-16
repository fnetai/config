import { test, expect, afterAll } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import loadConfig from '../.workspace/dist/default/esm/index.js';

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
