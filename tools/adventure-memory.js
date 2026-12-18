const files = new Map();
const identities = new Map();
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export class Buffer extends Uint8Array {
  static from(value, encoding) {
    if (typeof value !== 'string') return new Buffer(value);
    if (encoding === 'hex') return new Buffer(value.match(/../g).map((pair) => parseInt(pair, 16)));
    return new Buffer(encoder.encode(value));
  }
  static byteLength(value) { return Buffer.from(value).length; }
  static alloc(size) { return new Buffer(size); }
  toString() { return decoder.decode(this); }
  equals(other) { return this.length === other.length && this.every((byte, index) => byte === other[index]); }
}

export const constants = { O_RDONLY: 0, O_NOFOLLOW: 0 };
export const join = (...parts) => parts.join('/').replace(/\/+/g, '/');
export const dirname = (path) => path.slice(0, path.lastIndexOf('/'));
export const resolve = join;
export const isAbsolute = (path) => path.startsWith('/');
export const fileURLToPath = (url) => url.pathname;
export const randomUUID = () => crypto.randomUUID();
export const randomInt = (limit) => Math.floor(Math.random() * limit);
export const spawn = () => { throw new Error('离线试玩不支持本地服务。'); };
export function createHash() {
  let content = '';
  return {
    update(value) { content += String(value); return this; },
    digest(format) {
      if (!identities.has(content)) identities.set(content, identities.size + 1);
      return identities.get(content).toString(16).padStart(12, '0').padEnd(format === 'hex' ? 64 : 43, '0');
    },
  };
}

function fail(code) { throw Object.assign(new Error(code), { code }); }
export async function mkdir() {}
export async function readFile(path, encoding) {
  if (!files.has(path)) fail('ENOENT');
  const bytes = files.get(path);
  return encoding === 'utf8' || encoding?.encoding === 'utf8' ? bytes.toString() : bytes.slice();
}
export async function writeFile(path, value, options) {
  if (options?.flag === 'wx' && files.has(path)) fail('EEXIST');
  files.set(path, Buffer.from(value));
}
export async function unlink(path) { if (!files.delete(path)) fail('ENOENT'); }
export async function rm(path) { files.delete(path); }
export async function copyFile(source, target) { await writeFile(target, await readFile(source)); }
export async function rename(source, target) { await copyFile(source, target); await unlink(source); }
export async function readdir(path) {
  return [...files.keys()].filter((key) => dirname(key) === path).map((key) => key.slice(path.length + 1));
}
export async function lstat(path) {
  if (!files.has(path)) fail('ENOENT');
  return { size: files.get(path).length, isFile: () => true, isSymbolicLink: () => false };
}
export async function open(path, flags) {
  if (flags === 'wx') await writeFile(path, '', { flag: flags });
  if (!files.has(path)) fail('ENOENT');
  return {
    stat: () => lstat(path), writeFile: (value) => writeFile(path, value), readFile: (encoding) => readFile(path, encoding),
    async read(target, offset, size, start) {
      const bytes = files.get(path).subarray(start, start + size);
      target.set(bytes, offset);
      return { bytesRead: bytes.length };
    },
    async close() {}, async sync() {},
  };
}
