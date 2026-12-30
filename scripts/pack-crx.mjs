/**
 * Packs dist/ into a signed single-file Chromium CRX3 package:
 *   release/brave-plus-<version>.crx
 *
 * Uses a persistent RSA-2048 key (release/brave-plus.pem) so future rebuilds
 * keep the exact same Extension ID. Zero external dependencies.
 */
import {
  createHash,
  createPrivateKey,
  createPublicKey,
  createSign,
  generateKeyPairSync,
} from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const releaseDir = resolve(root, 'release');
const manifest = JSON.parse(readFileSync(resolve(root, 'dist/manifest.json'), 'utf8'));
const version = manifest.version;
const zipPath = resolve(releaseDir, `brave-plus-${version}.zip`);
const crxPath = resolve(releaseDir, `brave-plus-${version}.crx`);
const keyPath = resolve(releaseDir, 'brave-plus.pem');

if (!existsSync(zipPath)) {
  throw new Error(`ZIP archive not found at ${zipPath}. Run "npm run zip" first.`);
}

function encodeVarint(value) {
  const bytes = [];
  let v = value >>> 0;
  while (v >= 0x80) {
    bytes.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  bytes.push(v);
  return Buffer.from(bytes);
}

function pbBytesField(fieldNumber, data) {
  const tag = encodeVarint((fieldNumber << 3) | 2);
  const len = encodeVarint(data.length);
  return Buffer.concat([tag, len, data]);
}

function loadOrCreateKey() {
  mkdirSync(releaseDir, { recursive: true });
  if (existsSync(keyPath)) {
    return createPrivateKey(readFileSync(keyPath, 'utf8'));
  }
  const { privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  writeFileSync(keyPath, privateKey, { mode: 0o600 });
  return createPrivateKey(privateKey);
}

function crxIdToExtensionId(crxId) {
  let id = '';
  for (const byte of crxId) {
    id += String.fromCharCode(97 + ((byte >> 4) & 0x0f));
    id += String.fromCharCode(97 + (byte & 0x0f));
  }
  return id;
}

const privateKey = loadOrCreateKey();
const publicKeyDer = createPublicKey(privateKey).export({ type: 'spki', format: 'der' });
const crxId = createHash('sha256').update(publicKeyDer).digest().subarray(0, 16);
const signedHeaderData = pbBytesField(1, crxId);
const zipBuffer = readFileSync(zipPath);

// CRX3 signature covers: "CRX3 SignedData\0" || uint32le(len(signed_header_data)) || signed_header_data || zip
const signedHeaderLen = Buffer.alloc(4);
signedHeaderLen.writeUInt32LE(signedHeaderData.length, 0);

const signer = createSign('RSA-SHA256');
signer.update(Buffer.from('CRX3 SignedData\x00', 'ascii'));
signer.update(signedHeaderLen);
signer.update(signedHeaderData);
signer.update(zipBuffer);
const signature = signer.sign(privateKey);

const rsaProof = Buffer.concat([pbBytesField(1, publicKeyDer), pbBytesField(2, signature)]);
const header = Buffer.concat([pbBytesField(2, rsaProof), pbBytesField(10000, signedHeaderData)]);

const prelude = Buffer.alloc(12);
prelude.write('Cr24', 0, 'ascii');
prelude.writeUInt32LE(3, 4);
prelude.writeUInt32LE(header.length, 8);

const crxBuffer = Buffer.concat([prelude, header, zipBuffer]);
writeFileSync(crxPath, crxBuffer);

const extId = crxIdToExtensionId(crxId);
const sizeMb = (crxBuffer.length / (1024 * 1024)).toFixed(2);
console.log(`🧩 ${crxPath} (${sizeMb} MB)`);
console.log(`🔑 Key: ${keyPath}`);
console.log(`🆔 Extension ID: ${extId}`);
