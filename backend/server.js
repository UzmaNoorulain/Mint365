require('dotenv').config();

const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const connectDatabase = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const savingsRoutes = require('./routes/savingsRoutes');
const requireTrustedOrigin = require('./middleware/originMiddleware');

const app = express();
const port = Number(process.env.PORT || 3000);

if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('JWT_SECRET must contain at least 32 characters in production.');
}

app.disable('x-powered-by');
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
const apiOrigins = (process.env.API_ORIGIN || '')
  .split(',')
  .map(value => value.trim())
  .filter(Boolean)
  .map(value => new URL(value).origin);
const cspDirectives = {
  ...helmet.contentSecurityPolicy.getDefaultDirectives(),
  'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdnjs.cloudflare.com'],
  'style-src-attr': ["'unsafe-inline'"],
  'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com'],
  'connect-src': ["'self'", ...apiOrigins]
};
app.use(helmet({
  contentSecurityPolicy: { directives: cspDirectives },
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));
if (process.env.FRONTEND_URL) {
  app.use(cors({
    origin: process.env.FRONTEND_URL.split(',').map(value => value.trim()),
    credentials: true
  }));
}
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(requireTrustedOrigin);
app.use('/api/auth', authRoutes);
app.use('/api/savings', savingsRoutes);
app.use('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use(express.static(path.join(__dirname, '..', 'frontend'), {
  maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0,
  etag: true
}));
app.use((req, res) => res.status(404).json({ message: 'Not found.' }));
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  return res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters.');
  }
  await connectDatabase();
  app.listen(port, () => console.log(`Save365 listening on port ${port}`));
}

if (require.main === module) {
  start().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = app;
