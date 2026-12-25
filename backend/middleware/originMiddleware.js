function requireTrustedOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || !req.get('origin')) return next();
  const origin = req.get('origin');
  const configuredOrigins = (process.env.FRONTEND_URL || '')
    .split(',')
    .map(value => value.trim())
    .filter(Boolean)
    .map(value => {
      try { return new URL(value).origin; } catch { return ''; }
    });
  const requestOrigin = `${req.protocol}://${req.get('host')}`;
  if (configuredOrigins.includes(origin) || (!configuredOrigins.length && origin === requestOrigin)) return next();
  return res.status(403).json({ message: 'This request origin is not allowed.' });
}

module.exports = requireTrustedOrigin;
