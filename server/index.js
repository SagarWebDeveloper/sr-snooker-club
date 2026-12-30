require('dotenv').config();
const dns = require('dns');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const routes = require('./routes');
const { ensureIndexes } = require('./services/setup');

if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(','));

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error('MONGO_URI and JWT_SECRET must be set');
  if (require.main === module) process.exit(1);
}

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '4mb' }));
const authResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again later.' }
});
app.use('/api/auth/forgot-password', authResetLimiter);
app.use('/api/auth/verify-otp', authResetLimiter);
app.use('/api/auth/reset-password', authResetLimiter);
const setupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many setup attempts. Please try again later.' }
});
app.use('/api/auth/setup-request-otp', setupLimiter);
app.use('/api/auth/setup-resend-otp', setupLimiter);
app.use('/api/auth/setup', (req, res, next) => (req.path === '/' ? setupLimiter(req, res, next) : next()));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));
app.use('/api', routes);

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

app.use((err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Server error';
  if (err.name === 'CastError') { status = 400; message = 'Invalid ID'; }
  if (err.name === 'ValidationError') status = 400;
  if (err.code === 11000) { status = 409; message = 'Duplicate value'; }
  if (status === 500) { console.error(err); message = 'Something went wrong'; }
  res.status(status).json({ message });
});

let dbReady = null;
function connectDb() {
  if (!dbReady) {
    dbReady = mongoose
      .connect(process.env.MONGO_URI)
      .then(async () => {
        await ensureIndexes();
        console.log('MongoDB connected successfully');
      })
      .catch((err) => {
        dbReady = null;
        throw err;
      });
  }
  return dbReady;
}

module.exports = { app, connectDb };

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDb()
    .then(() => app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`)))
    .catch((err) => {
      console.error('MongoDB connection failed:', err.message);
      process.exit(1);
    });
}
