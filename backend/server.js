require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');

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

// Simple in-memory rate limiters (per IP, 15-minute window).
const RATE_WINDOW_MS = 15 * 60 * 1000;
const AUTH_RATE_LIMIT = 20;
const WRITE_RATE_LIMIT = 60;
const authAttempts = new Map(); // ip -> { count, resetAt }
const writeAttempts = new Map(); // ip -> { count, resetAt }

function makeRateLimiter(store, maxRequests, { skipReads = false } = {}) {
  return function rateLimiter(req, res, next) {
    if (skipReads && req.method === 'GET') return next();
    const now = Date.now();
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    let entry = store.get(ip);

    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + RATE_WINDOW_MS };
      store.set(ip, entry);
    }

    entry.count += 1;

    if (entry.count > maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.set('Retry-After', String(retryAfterSec));
      return res
        .status(429)
        .json({ message: 'Too many requests, please try again later' });
    }

    return next();
  };
}

// Periodically prune expired entries from both maps so memory stays bounded.
setInterval(() => {
  const now = Date.now();
  for (const store of [authAttempts, writeAttempts]) {
    for (const [ip, entry] of store) {
      if (now >= entry.resetAt) store.delete(ip);
    }
  }
}, RATE_WINDOW_MS).unref();

const authRateLimit = makeRateLimiter(authAttempts, AUTH_RATE_LIMIT);
const writeRateLimit = makeRateLimiter(writeAttempts, WRITE_RATE_LIMIT, {
  skipReads: true,
});

app.get('/', (req, res) => {
  res.json({ message: '3W Social API running' });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptime: Math.floor(process.uptime()),
  });
});

app.use('/api/auth', authRateLimit, require('./routes/auth'));
app.use('/api/users', writeRateLimit, require('./routes/users'));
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
