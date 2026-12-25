const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  const token = req.cookies?.save365_token;
  if (!token) return res.status(401).json({ message: 'Please sign in to continue.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.userId = payload.sub;
    return next();
  } catch {
    res.clearCookie('save365_token', cookieOptions());
    return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
  }
}

function cookieOptions(maxAge) {
  const crossSite = process.env.CROSS_SITE_COOKIES === 'true';
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || crossSite,
    sameSite: crossSite ? 'none' : 'lax',
    path: '/',
    ...(maxAge ? { maxAge } : {})
  };
}

module.exports = { requireAuth, cookieOptions };
