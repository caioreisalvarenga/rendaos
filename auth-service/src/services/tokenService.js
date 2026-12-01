import jwt from 'jsonwebtoken';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { generateKeyPairSync } from 'node:crypto';
import { env } from '../config/env.js';

export class TokenService {
  constructor() {
    this._ensureKeys();
    this.privateKey = readFileSync(resolve(env.jwtPrivateKeyPath), 'utf8');
    this.publicKey = readFileSync(resolve(env.jwtPublicKeyPath), 'utf8');
  }

  _ensureKeys() {
    const priv = resolve(env.jwtPrivateKeyPath);
    const pub = resolve(env.jwtPublicKeyPath);
    if (existsSync(priv) && existsSync(pub)) return;
    mkdirSync(dirname(priv), { recursive: true });
    mkdirSync(dirname(pub), { recursive: true });
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    writeFileSync(priv, privateKey);
    writeFileSync(pub, publicKey);
  }

  sign(payload) {
    return jwt.sign(payload, this.privateKey, {
      algorithm: 'RS256',
      expiresIn: env.jwtExpiresIn,
    });
  }

  verify(token) {
    return jwt.verify(token, this.publicKey, { algorithms: ['RS256'] });
  }
}
