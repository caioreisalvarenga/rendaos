import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export class MailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    });
  }

  async sendOtpEmail(to, otp) {
    const subject = 'RendaOS - Código de recuperação de senha';
    const text = `Seu código de recuperação é: ${otp}. Ele expira em ${env.otpTtlMinutes} minutos.`;
    const html = `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#1f2937">
        <h2>Recuperação de senha</h2>
        <p>Use o código abaixo para redefinir sua senha:</p>
        <p style="font-size:28px;font-weight:bold;letter-spacing:4px">${otp}</p>
        <p>Este código expira em ${env.otpTtlMinutes} minutos.</p>
        <p>Se você não solicitou, ignore este e-mail.</p>
      </div>
    `;

    try {
      await this.transporter.sendMail({ from: env.smtp.from, to, subject, text, html });
    } catch (err) {
      // In dev, don't block the flow if Mailtrap isn't configured; log OTP for testing.
      console.error('[MailService] Failed to send email:', err.message);
      console.info(`[MailService][DEV] OTP for ${to}: ${otp}`);
    }
  }
}
