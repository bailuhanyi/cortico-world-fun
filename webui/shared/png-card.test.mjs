import assert from 'node:assert/strict';
import test from 'node:test';
import { createCoverPng, decodePngTextChunk, encodePngTextChunk, PNG_CARD_MAX_BYTES, bytesToBase64, base64ToBytes } from './png-card.js';

test('PNG tEXt round trips UTF-8 Base64 metadata', () => {
  const payload = JSON.stringify({ title: '故事卡', subtitle: '地点：折潮港 🐟' });
  const encoded = bytesToBase64(new TextEncoder().encode(payload));
  const png = encodePngTextChunk(createCoverPng(), 'cortico-fun-story', encoded);
  assert.deepEqual(new Uint8Array(png.slice(0, 8)), new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]));
  assert.equal(new TextDecoder().decode(base64ToBytes(decodePngTextChunk(png, 'cortico-fun-story'))), payload);
});

test('rejects invalid PNG, CRC damage and missing chunks', () => {
  assert.equal(decodePngTextChunk(new Uint8Array([1, 2, 3]), 'x'), null);
  assert.equal(decodePngTextChunk(createCoverPng(), 'x'), null);
  const png = encodePngTextChunk(createCoverPng(), 'x', 'value');
  const damaged = new Uint8Array(png); damaged[damaged.length - 20] ^= 1;
  assert.throws(() => decodePngTextChunk(damaged, 'x'), /CRC/);
  const malformed = new Uint8Array(encodePngTextChunk(createCoverPng(), 'x', 'value'));
  malformed[malformed.length - 17] ^= 1;
  assert.throws(() => decodePngTextChunk(malformed, 'x'), /CRC/);
});

test('enforces metadata size limit', () => {
  assert.throws(() => encodePngTextChunk(createCoverPng(), 'x', 'a'.repeat(PNG_CARD_MAX_BYTES + 1)), /exceeds/);
});

console.log('png-card tests passed');
