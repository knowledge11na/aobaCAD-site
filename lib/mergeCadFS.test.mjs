import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeCadFS } from './mergeCadFS.js';

const file = (id, savedAt, value) => ({ id, savedAt, payload: { value } });
const fs = (files) => ({ folders: [{ id: 'folder', name: 'folder', files }] });

test('sync keeps the newest version of an overwritten drawing in either direction', () => {
  const oldFile = file('drawing', 100, 'old');
  const newFile = file('drawing', 200, 'new');

  assert.deepEqual(mergeCadFS(fs([oldFile]), fs([newFile])).folders[0].files, [newFile]);
  assert.deepEqual(mergeCadFS(fs([newFile]), fs([oldFile])).folders[0].files, [newFile]);
});

test('sync preserves unrelated files and resolves repeated incoming IDs', () => {
  const existing = file('existing', 100, 'existing');
  const first = file('new', 100, 'first');
  const latest = file('new', 200, 'latest');
  const original = fs([existing]);

  const merged = mergeCadFS(original, fs([first, latest]));
  assert.deepEqual(merged.folders[0].files, [latest, existing]);
  assert.deepEqual(original.folders[0].files, [existing]);
});

test('sync retains existing data when incoming timestamps are missing or equal', () => {
  const existing = file('drawing', 100, 'existing');
  assert.deepEqual(mergeCadFS(fs([existing]), fs([file('drawing', undefined, 'missing')])).folders[0].files, [existing]);
  assert.deepEqual(mergeCadFS(fs([existing]), fs([file('drawing', 100, 'equal')])).folders[0].files, [existing]);
});
