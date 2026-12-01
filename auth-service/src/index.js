import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { getDb } from './db/database.js';
import { PasswordService } from './services/passwordService.js';
import { TokenService } from './services/tokenService.js';
import { MailService } from './services/mailService.js';
import { OtpService } from './services/otpService.js';
import { AuthService } from './services/authService.js';
import { FinancialDataClient } from './clients/financialDataClient.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { errorMiddleware } from './middleware/errorMiddleware.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createApiRoutes } from './routes/apiRoutes.js';

await getDb();

const app = express();
app.use(helmet());
app.use(cors({ origin: env.frontendUrl, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

const passwordService = new PasswordService();
const tokenService = new TokenService();
const mailService = new MailService();
const otpService = new OtpService();
const authService = new AuthService({ passwordService, tokenService, otpService, mailService });
const financialDataClient = new FinancialDataClient();
const authMiddleware = createAuthMiddleware(tokenService);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

const authRoutes = createAuthRoutes(authService);
// Protect /auth/me
app.use('/auth', (req, res, next) => {
  if (req.path === '/me') return authMiddleware(req, res, next);
  return next();
}, authRoutes);

app.use('/api', authMiddleware, createApiRoutes(financialDataClient));

app.use(errorMiddleware);

app.listen(env.port, () => {
  console.log(`Auth service listening on port ${env.port}`);
});
