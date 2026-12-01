import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const privatePath = resolve(process.env.JWT_PRIVATE_KEY_PATH || './keys/private.pem');
const publicPath = resolve(process.env.JWT_PUBLIC_KEY_PATH || './keys/public.pem');

if (existsSync(privatePath) && existsSync(publicPath)) {
  console.log('Keys already exist.');
  process.exit(0);
}

mkdirSync(dirname(privatePath), { recursive: true });
mkdirSync(dirname(publicPath), { recursive: true });

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

writeFileSync(privatePath, privateKey);
writeFileSync(publicPath, publicKey);
console.log('RSA keys generated:', { privatePath, publicPath });
