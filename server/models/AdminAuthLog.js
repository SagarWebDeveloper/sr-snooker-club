const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null, index: true },
    action: { type: String, required: true, trim: true },
    channel: { type: String, enum: ['email', 'mobile', 'system', ''], default: '' },
    status: { type: String, enum: ['success', 'failure'], default: 'success' },
    destinationMasked: { type: String, default: '' },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

schema.index({ createdAt: -1 });

module.exports = mongoose.model('AdminAuthLog', schema);
