export function createAuthMiddleware(tokenService) {
  return (req, res, next) => {
    const cookieToken = req.cookies?.rendaos_token;
    const header = req.headers.authorization;
    const headerToken = header?.startsWith('Bearer ') ? header.slice(7) : null;
    const token = cookieToken || headerToken;

    if (!token) {
      return res.status(401).json({ error: 'Não autenticado.' });
    }
    try {
      const payload = tokenService.verify(token);
      req.user = payload;
      return next();
    } catch {
      return res.status(401).json({ error: 'Token inválido ou expirado.' });
    }
  };
}
