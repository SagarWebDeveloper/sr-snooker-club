const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    _id: { type: String, default: 'singleton' },
    setupCompleted: { type: Boolean, default: false, index: true },
    completedAt: { type: Date, default: null },
    completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    lockToken: { type: String, default: null },
    lockExpiresAt: { type: Date, default: null }
  },
  { timestamps: true, versionKey: false }
);

module.exports = mongoose.model('AdminSetupState', schema);
