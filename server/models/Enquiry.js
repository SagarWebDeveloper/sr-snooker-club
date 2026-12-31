const mongoose = require('mongoose');

const enquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, default: '', trim: true, maxlength: 20 },
    message: { type: String, required: true, maxlength: 1000 },
    branch: { type: String, default: '', trim: true },
    service: { type: String, default: '', trim: true, maxlength: 80 },
    preferredTime: { type: String, default: '', trim: true, maxlength: 80 },
    status: { type: String, enum: ['new', 'read', 'closed'], default: 'new' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Enquiry', enquirySchema);
