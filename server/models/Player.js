const mongoose = require('mongoose');
const crypto = require('crypto');

const playerSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true, sparse: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, enum: ['champion', 'player'], default: 'player' },
    chip: { type: String, default: '', trim: true, maxlength: 60 },
    badge: { type: String, default: '', trim: true, maxlength: 60 },
    title: { type: String, default: '', trim: true, maxlength: 160 },
    specialty: { type: String, default: '', trim: true, maxlength: 120 },
    photo: { type: String, default: '', trim: true, maxlength: 3000000 },
    rank: { type: String, default: '', trim: true, maxlength: 60 },
    trophies: { type: Number, default: 0, min: 0 },
    highestBreak: { type: Number, default: 0, min: 0 },
    matchesWon: { type: Number, default: 0, min: 0 },
    bio: { type: String, default: '', trim: true, maxlength: 600 },
    quote: { type: String, default: '', trim: true, maxlength: 300 },
    transparentPortrait: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Player', playerSchema);
