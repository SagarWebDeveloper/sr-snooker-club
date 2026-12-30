const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, index: true },
    passwordHash: { type: String, required: true },
    emailOtpHash: { type: String, default: '' },
    mobileOtpHash: { type: String, default: '' },
    emailExpiresAt: { type: Date, default: null },
    mobileExpiresAt: { type: Date, default: null },
    emailAttempts: { type: Number, default: 0 },
    mobileAttempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    emailVerified: { type: Boolean, default: false },
    mobileVerified: { type: Boolean, default: false },
    emailVerifiedAt: { type: Date, default: null },
    mobileVerifiedAt: { type: Date, default: null },
    resendCount: { type: Number, default: 0 },
    maxResends: { type: Number, default: 3 },
    lastOtpSentAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['pending', 'verifying', 'completed', 'expired', 'blocked', 'failed'],
      default: 'pending',
      index: true
    },
    expiresAt: { type: Date, required: true },
    requestIp: { type: String, default: '' },
    userAgent: { type: String, default: '' }
  },
  { timestamps: true }
);

schema.index({ createdAt: -1 });
schema.index({ email: 1, createdAt: -1 });
schema.index({ phone: 1, createdAt: -1 });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('AdminRegistrationSession', schema);
