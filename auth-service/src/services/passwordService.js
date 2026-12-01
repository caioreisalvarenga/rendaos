import bcrypt from 'bcryptjs';

const BCRYPT_COST = 12;

export class PasswordService {
  async hash(password) {
    return bcrypt.hash(password, BCRYPT_COST);
  }

  async verify(password, hash) {
    return bcrypt.compare(password, hash);
  }

  validateStrength(password) {
    if (typeof password !== 'string' || password.length < 8) {
      return 'A senha deve ter no mínimo 8 caracteres.';
    }
    if (!/[A-Z]/.test(password)) {
      return 'A senha deve conter pelo menos uma letra maiúscula.';
    }
    if (!/[0-9]/.test(password)) {
      return 'A senha deve conter pelo menos um número.';
    }
    return null;
  }
}
