const mongoose = require('mongoose');

const gallerySchema = new mongoose.Schema(
  {
    title: { type: String, default: '', trim: true, maxlength: 120 },
    image: { type: String, required: true, trim: true, maxlength: 3000000 }
  },
  { timestamps: true }
);

gallerySchema.index({ createdAt: -1 });

module.exports = mongoose.model('GalleryImage', gallerySchema);
