const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const MAX_TEXT_BYTES = 512 * 1024;
const encoder = typeof TextEncoder === 'function' ? new TextEncoder() : null;
const decoder = typeof TextDecoder === 'function' ? new TextDecoder('utf-8', { fatal: true }) : null;

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let bit = 0; bit < 8; bit++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function readU32(bytes, offset) {
  return (((bytes[offset] << 24) >>> 0) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0;
}

function writeU32(value) {
  return new Uint8Array([(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255]);
}

function hasSignature(bytes) {
  return bytes instanceof Uint8Array && bytes.length >= PNG_SIGNATURE.length
    && PNG_SIGNATURE.every((value, index) => bytes[index] === value);
}

function chunk(type, data) {
  const typeBytes = new Uint8Array(type.split('').map((char) => char.charCodeAt(0)));
  const body = new Uint8Array(typeBytes.length + data.length);
  body.set(typeBytes); body.set(data, typeBytes.length);
  const result = new Uint8Array(12 + data.length);
  result.set(writeU32(data.length), 0); result.set(body, 4); result.set(writeU32(crc32(body)), 8 + data.length);
  return result;
}

function textBytes(keyword, text) {
  if (typeof keyword !== 'string' || !/^[\x20-\x7e]{1,79}$/u.test(keyword) || keyword.includes('=')) {
    throw new TypeError('PNG tEXt keyword must be 1–79 printable Latin-1 characters.');
  }
  if (typeof text !== 'string') throw new TypeError('PNG tEXt value must be a string.');
  const key = new Uint8Array(keyword.split('').map((char) => char.charCodeAt(0)));
  const value = encoder ? encoder.encode(text) : new Uint8Array(unescape(encodeURIComponent(text)).split('').map((char) => char.charCodeAt(0)));
  if (value.length > MAX_TEXT_BYTES) throw new RangeError(`PNG card metadata exceeds ${MAX_TEXT_BYTES} bytes.`);
  const data = new Uint8Array(key.length + 1 + value.length);
  data.set(key); data[key.length] = 0; data.set(value, key.length + 1);
  return data;
}

export function encodePngTextChunk(pngUint8Array, keyword, text) {
  const png = pngUint8Array instanceof Uint8Array ? pngUint8Array : new Uint8Array(pngUint8Array ?? []);
  if (!hasSignature(png)) throw new Error('Invalid PNG signature.');
  const metadata = chunk('tEXt', textBytes(keyword, text));
  let offset = 8;
  while (offset + 12 <= png.length) {
    const length = readU32(png, offset);
    const end = offset + 12 + length;
    if (end > png.length) throw new Error('Truncated PNG chunk.');
    const type = String.fromCharCode(...png.subarray(offset + 4, offset + 8));
    if (type === 'IEND') {
      const result = new Uint8Array(png.length + metadata.length);
      result.set(png.subarray(0, offset)); result.set(metadata, offset); result.set(png.subarray(offset), offset + metadata.length);
      return result;
    }
    offset = end;
  }
  throw new Error('PNG has no IEND chunk.');
}

export function decodePngTextChunk(pngUint8Array, keyword) {
  const png = pngUint8Array instanceof Uint8Array ? pngUint8Array : new Uint8Array(pngUint8Array ?? []);
  if (!hasSignature(png)) return null;
  let offset = 8;
  while (offset + 12 <= png.length) {
    const length = readU32(png, offset);
    const end = offset + 12 + length;
    if (end > png.length) throw new Error('Truncated PNG chunk.');
    const typeBytes = png.subarray(offset + 4, offset + 8);
    const type = String.fromCharCode(...typeBytes);
    const body = png.subarray(offset + 4, offset + 8 + length);
    const expected = readU32(png, offset + 8 + length);
    if (crc32(body) !== expected) throw new Error(`PNG ${type} CRC mismatch.`);
    if (type === 'tEXt') {
      const zero = png.indexOf(0, offset + 8);
      if (zero >= 0 && zero < offset + 8 + length) {
        const found = String.fromCharCode(...png.subarray(offset + 8, zero));
        if (found === keyword) {
          const value = png.subarray(zero + 1, offset + 8 + length);
          if (value.length > MAX_TEXT_BYTES) throw new RangeError(`PNG card metadata exceeds ${MAX_TEXT_BYTES} bytes.`);
          try { return decoder ? decoder.decode(value) : decodeUtf8(value); }
          catch { throw new Error('PNG tEXt value is not valid UTF-8.'); }
        }
      }
    }
    offset = end;
    if (type === 'IEND') break;
  }
  return null;
}

function decodeUtf8(bytes) {
  let result = '';
  for (let i = 0; i < bytes.length;) {
    const first = bytes[i++];
    if (first < 128) result += String.fromCharCode(first);
    else if (first < 224) result += String.fromCharCode(((first & 31) << 6) | (bytes[i++] & 63));
    else if (first < 240) result += String.fromCharCode(((first & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63));
    else { const code = ((first & 7) << 18) | ((bytes[i++] & 63) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63); result += String.fromCodePoint(code); }
  }
  return result;
}

const MINIMAL_PNG = new Uint8Array([
  137,80,78,71,13,10,26,10, 0,0,0,13, 73,72,68,82, 0,0,0,1, 0,0,0,1, 8,6,0,0,0, 31,21,196,137,
  0,0,0,13, 73,68,65,84, 120,156,99,248,207,192,240,31,0,5,0,1,255, 137,153,61,29, 0,0,0,0, 73,69,78,68,174,66,96,130,
]);

export function createCoverPng({ title = '', subtitle = '', color = '#00a870' } = {}) {
  const doc = globalThis.document;
  if (doc?.createElement) {
    try {
      const canvas = doc.createElement('canvas'); canvas.width = 900; canvas.height = 500;
      const context = canvas.getContext?.('2d');
      if (context && typeof canvas.toDataURL === 'function') {
        context.fillStyle = color; context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#ffffff'; context.font = 'bold 48px sans-serif'; context.fillText(String(title).slice(0, 28), 54, 220);
        context.font = '24px sans-serif'; context.fillText(String(subtitle).slice(0, 52), 56, 275);
        const encoded = canvas.toDataURL('image/png').split(',')[1];
        return base64ToBytes(encoded);
      }
    } catch { /* fall through to deterministic PNG */ }
  }
  return new Uint8Array(MINIMAL_PNG);
}

export function base64ToBytes(value) {
  if (typeof atob === 'function') { const binary = atob(value); return Uint8Array.from(binary, (char) => char.charCodeAt(0)); }
  return Uint8Array.from(Buffer.from(value, 'base64'));
}

export function bytesToBase64(bytes) {
  if (typeof btoa === 'function') { let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte); return btoa(binary); }
  return Buffer.from(bytes).toString('base64');
}

export const PNG_CARD_MAX_BYTES = MAX_TEXT_BYTES;
