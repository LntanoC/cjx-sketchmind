import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publishOutputs } from './publish-outputs.mjs';

function workspace(t) {
  const dir = mkdtempSync(join(tmpdir(), 'sketchmind-publish-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const stage = join(dir, 'stage');
  mkdirSync(stage);
  writeFileSync(join(stage, 'diagram.excalidraw'), 'new scene');
  return { dir, stage, stem: join(dir, '订单') };
}

test('an invalid final destination does not publish an earlier scene', t => {
  const { stage, stem } = workspace(t);
  mkdirSync(stem + '.png');
  assert.throws(() => publishOutputs(stage, stem, ['excalidraw', 'png'], true), /regular output file/);
  assert.equal(existsSync(stem + '.excalidraw'), false);
});

test('a failure after the first publish restores existing files, removes new ones, and allows retry', t => {
  const { stage, stem } = workspace(t);
  const extensions = ['excalidraw', 'svg', 'png'];
  writeFileSync(stem + '.excalidraw', 'old scene');
  writeFileSync(stem + '.png', 'old preview');
  writeFileSync(join(stage, 'diagram.svg'), 'new svg');
  assert.throws(() => publishOutputs(stage, stem, extensions, true), { code: 'ENOENT' });
  assert.equal(readFileSync(stem + '.excalidraw', 'utf8'), 'old scene');
  assert.equal(readFileSync(stem + '.png', 'utf8'), 'old preview');
  assert.equal(existsSync(stem + '.svg'), false);
  writeFileSync(join(stage, 'diagram.png'), 'new preview');
  publishOutputs(stage, stem, extensions, true);
  assert.deepEqual(extensions.map(ext => readFileSync(stem + '.' + ext, 'utf8')), ['new scene', 'new svg', 'new preview']);
});

test('existing exports require force and a competing publisher retains its lock', t => {
  const { dir, stage, stem } = workspace(t);
  writeFileSync(stem + '.excalidraw', 'first');
  assert.throws(() => publishOutputs(stage, stem, ['excalidraw'], false), /already exists/);
  const lock = join(dir, '.订单.publishing');
  mkdirSync(lock);
  assert.throws(() => publishOutputs(stage, stem, ['excalidraw'], true), /export owns/);
  assert(existsSync(lock));
  assert.equal(readFileSync(stem + '.excalidraw', 'utf8'), 'first');
});
