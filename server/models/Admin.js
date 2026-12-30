const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, default: 'Admin', trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    phone: { type: String, default: '', trim: true },
    avatar: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    shopNumber: { type: String, default: '', trim: true },
    emergencyContact: { type: String, default: '', trim: true },
    tagline: { type: String, default: '', trim: true },
    bio: { type: String, default: '', trim: true },
    quote: { type: String, default: '', trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ['admin'], default: 'admin' },
    emailVerified: { type: Boolean, default: false },
    mobileVerified: { type: Boolean, default: false },
    passwordChangedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

adminSchema.index(
  { phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: 'string', $gt: '' } } }
);

const BCRYPT_PREFIX = /^\$2[abxy]\$/;

adminSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  if (typeof this.password === 'string' && BCRYPT_PREFIX.test(this.password)) return;
  this.password = await bcrypt.hash(this.password, 10);
  if (!this.isNew) this.passwordChangedAt = new Date();
});

adminSchema.statics.hashPassword = function (plain) {
  return bcrypt.hash(plain, 10);
};

adminSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model('Admin', adminSchema);
