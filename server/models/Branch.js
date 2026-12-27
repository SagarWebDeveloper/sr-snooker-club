const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, unique: true, trim: true },
    image: { type: String, default: '' },
    address: { type: String, required: true, trim: true },
    phone: { type: String, default: '', trim: true },
    whatsapp: { type: String, default: '', trim: true },
    openingHours: { type: String, default: '' },
    snookerTables: { type: Number, default: 0, min: 0 },
    poolTables: { type: Number, default: 0, min: 0 },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    description: { type: String, default: '', maxlength: 1000 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Branch', branchSchema);
