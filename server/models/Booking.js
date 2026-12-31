const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    email: { type: String, default: '', trim: true, lowercase: true, maxlength: 160 },
    branch: { type: String, default: '', trim: true, maxlength: 120 },
    tableType: { type: String, default: '', trim: true, maxlength: 80 },
    players: { type: String, default: '', trim: true, maxlength: 40 },
    preferredTime: { type: String, default: '', trim: true, maxlength: 80 },
    message: { type: String, default: '', trim: true, maxlength: 1000 },
    status: { type: String, enum: ['new', 'read', 'closed'], default: 'new' }
  },
  { timestamps: true }
);

bookingSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
