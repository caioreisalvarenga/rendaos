import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../utils/asyncHandler.js';
import { env } from '../config/env.js';

const registerSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const forgotSchema = z.object({
  email: z.string().email(),
});

const resetSchema = z.object({
  email: z.string().email(),
  otp: z.string().regex(/^\d{6}$/),
  newPassword: z.string().min(8),
});

function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSecure ? 'none' : 'lax',
    maxAge: 60 * 60 * 1000,
    path: '/',
  };
}

export function createAuthRoutes(authService) {
  const router = Router();

  router.post('/register', asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);
    const { user, token } = await authService.register(body);
    res.cookie('rendaos_token', token, cookieOptions());
    res.status(201).json({ user });
  }));

  router.post('/login', asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const { user, token } = await authService.login(body);
    res.cookie('rendaos_token', token, cookieOptions());
    res.json({ user });
  }));

  router.post('/logout', (_req, res) => {
    res.clearCookie('rendaos_token', { ...cookieOptions(), maxAge: 0 });
    res.status(204).send();
  });

  router.post('/forgot-password', asyncHandler(async (req, res) => {
    const body = forgotSchema.parse(req.body);
    await authService.forgotPassword(body);
    res.json({ ok: true, message: 'Se o e-mail existir, um código foi enviado.' });
  }));

  router.post('/reset-password', asyncHandler(async (req, res) => {
    const body = resetSchema.parse(req.body);
    await authService.resetPassword(body);
    res.json({ ok: true, message: 'Senha redefinida com sucesso.' });
  }));

  router.get('/me', (req, res) => {
    // req.user is set by auth middleware when mounted with it; but /me is here for convenience.
    if (!req.user) return res.status(401).json({ error: 'Não autenticado.' });
    res.json({ user: { id: req.user.sub, email: req.user.email, name: req.user.name } });
  });

  return router;
}
