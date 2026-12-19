require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const connectDB = require('./config/db');

const app = express();

// Behind Render's proxy, req.ip should reflect the real client IP
// (needed for the rate limiter below to be per-user, not per-proxy).
app.set('trust proxy', 1);

app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS: only the origins listed in CLIENT_URL (comma-separated) plus the
// local Vite dev server. No wildcard subdomains.
const allowedOrigins = [
  ...new Set([
    ...(process.env.CLIENT_URL || '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    ...(process.env.NODE_ENV === 'production' ? [] : ['http://localhost:5173']),
  ]),
];

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no Origin header (curl, health checks, mobile).
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      // Disallowed origin: no CORS headers, browser blocks the response.
      return callback(null, false);
    },
  })
);

app.use(express.json({ limit: '4mb' }));

// Simple in-memory rate limit for auth routes: 20 requests / 15 min / IP.
// Fine for a single instance; resets on restart.
const AUTH_RATE_LIMIT = 20;
const AUTH_RATE_WINDOW_MS = 15 * 60 * 1000;
const authAttempts = new Map(); // ip -> { count, resetAt }

function authRateLimit(req, res, next) {
  const now = Date.now();
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  let entry = authAttempts.get(ip);

  if (!entry || now >= entry.resetAt) {
    entry = { count: 0, resetAt: now + AUTH_RATE_WINDOW_MS };
    authAttempts.set(ip, entry);
  }

  entry.count += 1;

  if (entry.count > AUTH_RATE_LIMIT) {
    return res
      .status(429)
      .json({ message: 'Too many requests, please try again later' });
  }

  return next();
}

// Occasionally drop expired entries so the map does not grow forever.
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of authAttempts) {
    if (now >= entry.resetAt) authAttempts.delete(ip);
  }
}, AUTH_RATE_WINDOW_MS).unref();

app.get('/', (req, res) => {
  res.json({ message: '3W Social API running' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRateLimit, require('./routes/auth'));
// Write limiter: 60 mutating requests / 15 min / IP (spam/storage DoS).
const writeAttempts = new Map();
function writeRateLimit(req, res, next) {
  if (req.method === 'GET') return next();
  const now = Date.now();
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  let entry = writeAttempts.get(ip);
  if (!entry || now >= entry.resetAt) {
    entry = { count: 0, resetAt: now + AUTH_RATE_WINDOW_MS };
    writeAttempts.set(ip, entry);
  }
  entry.count += 1;
  if (entry.count > 60) {
    return res.status(429).json({ message: 'Too many requests, please try again later' });
  }
  return next();
}
app.use('/api/posts', writeRateLimit, require('./routes/posts'));

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Global error handler. Log the real error server-side; never leak stack
// traces or Mongoose/driver details to clients.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body too large' });
  }

  const isMalformedJson =
    err &&
    (err.type === 'entity.parse.failed' ||
      (err instanceof SyntaxError && 'body' in err));

  if (isMalformedJson) {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }

  console.error(err);
  return res.status(500).json({ message: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;

// Only connect + listen when run directly (`node server.js`).
// When required (e.g. by tests), just export the app.
if (require.main === module) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('JWT_SECRET must be set and at least 32 characters');
    process.exit(1);
  }
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server on ${PORT}`);
      });
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = app;
