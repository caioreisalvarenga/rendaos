import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { execute, queryOne } from '../db/database.js';

export class OtpService {
  generateCode() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  async createForUser(userId) {
    const otp = this.generateCode();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + env.otpTtlMinutes * 60 * 1000).toISOString();
    execute(
      'INSERT INTO password_otps (user_id, otp_hash, expires_at) VALUES (?, ?, ?)',
      [userId, otpHash, expiresAt]
    );
    return otp;
  }

  async validateForUser(userId, otp) {
    const rows = queryOne(
      `SELECT * FROM password_otps
       WHERE user_id = ? AND used_at IS NULL
       ORDER BY created_at DESC LIMIT 1`,
      [userId]
    );
    if (!rows) return { valid: false, reason: 'Código inválido ou expirado.' };
    if (new Date(rows.expires_at).getTime() < Date.now()) {
      return { valid: false, reason: 'Código expirado.' };
    }
    const ok = await bcrypt.compare(String(otp), rows.otp_hash);
    if (!ok) return { valid: false, reason: 'Código inválido.' };
    return { valid: true, otpRow: rows };
  }

  markUsed(id) {
    execute('UPDATE password_otps SET used_at = datetime(\'now\') WHERE id = ?', [id]);
  }
}
