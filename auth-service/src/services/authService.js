import { execute, queryOne } from '../db/database.js';

export class AuthService {
  constructor({ passwordService, tokenService, otpService, mailService }) {
    this.passwordService = passwordService;
    this.tokenService = tokenService;
    this.otpService = otpService;
    this.mailService = mailService;
  }

  async register({ name, email, password }) {
    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = queryOne('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existing) {
      const err = new Error('E-mail já cadastrado.');
      err.status = 409;
      throw err;
    }
    const strengthError = this.passwordService.validateStrength(password);
    if (strengthError) {
      const err = new Error(strengthError);
      err.status = 400;
      throw err;
    }
    const passwordHash = await this.passwordService.hash(password);
    execute(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [String(name).trim(), normalizedEmail, passwordHash]
    );
    const user = queryOne('SELECT id, name, email, created_at FROM users WHERE email = ?', [normalizedEmail]);
    const token = this.tokenService.sign({ sub: user.id, email: user.email, name: user.name });
    return { user, token };
  }

  async login({ email, password }) {
    const normalizedEmail = String(email).toLowerCase().trim();
    const user = queryOne('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
    if (!user) {
      const err = new Error('Credenciais inválidas.');
      err.status = 401;
      throw err;
    }
    const ok = await this.passwordService.verify(password, user.password_hash);
    if (!ok) {
      const err = new Error('Credenciais inválidas.');
      err.status = 401;
      throw err;
    }
    const token = this.tokenService.sign({ sub: user.id, email: user.email, name: user.name });
    return {
      user: { id: user.id, name: user.name, email: user.email, created_at: user.created_at },
      token,
    };
  }

  async forgotPassword({ email }) {
    const normalizedEmail = String(email).toLowerCase().trim();
    const user = queryOne('SELECT id, email FROM users WHERE email = ?', [normalizedEmail]);
    // Always respond success to avoid account enumeration.
    if (!user) return { ok: true };
    const otp = await this.otpService.createForUser(user.id);
    await this.mailService.sendOtpEmail(user.email, otp);
    return { ok: true };
  }

  async resetPassword({ email, otp, newPassword }) {
    const normalizedEmail = String(email).toLowerCase().trim();
    const user = queryOne('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
    if (!user) {
      const err = new Error('Código inválido ou expirado.');
      err.status = 400;
      throw err;
    }
    const strengthError = this.passwordService.validateStrength(newPassword);
    if (strengthError) {
      const err = new Error(strengthError);
      err.status = 400;
      throw err;
    }
    const validation = await this.otpService.validateForUser(user.id, otp);
    if (!validation.valid) {
      const err = new Error(validation.reason);
      err.status = 400;
      throw err;
    }
    const passwordHash = await this.passwordService.hash(newPassword);
    execute('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, user.id]);
    this.otpService.markUsed(validation.otpRow.id);
    return { ok: true };
  }
}
