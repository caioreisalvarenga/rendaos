import { ZodError } from 'zod';

export function errorMiddleware(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Dados inválidos.',
      detail: err.flatten(),
    });
  }
  const status = err.status || 500;
  const message = err.message || 'Erro interno do servidor.';
  if (status >= 500) {
    console.error(err);
  }
  res.status(status).json({ error: message, detail: err.detail });
}
