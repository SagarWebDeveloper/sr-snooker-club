const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const schema = new mongoose.Schema(
  {
    _id: { type: String, default: 'singleton' },
    keyHash: { type: String, required: true }
  },
  { timestamps: true, versionKey: false }
);

schema.statics.setKey = async function (plainKey) {
  const keyHash = await bcrypt.hash(String(plainKey), 10);
  return this.findByIdAndUpdate(
    'singleton',
    { $set: { keyHash } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

schema.statics.verifyKey = async function (plainKey) {
  const doc = await this.findById('singleton');
  if (!doc || !doc.keyHash) return false;
  return bcrypt.compare(String(plainKey), doc.keyHash);
};

module.exports = mongoose.model('AdminAccess', schema);
