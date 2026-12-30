const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
    channel: { type: String, enum: ['email', 'mobile'], required: true },
    destinationMasked: { type: String, default: '' },
    destinationHash: { type: String, default: '' },
    otpHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    status: {
      type: String,
      enum: ['pending', 'verified', 'consumed', 'expired', 'blocked', 'failed'],
      default: 'pending'
    },
    resetTokenHash: { type: String, default: '' },
    resetTokenExpiresAt: { type: Date, default: null },
    requestIp: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    lastError: { type: String, default: '' }
  },
  { timestamps: true }
);

schema.index({ adminId: 1, createdAt: -1 });
schema.index({ adminId: 1, channel: 1, status: 1 });

module.exports = mongoose.model('PasswordResetOtp', schema);
