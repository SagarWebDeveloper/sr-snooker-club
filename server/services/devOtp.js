const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const FILE = path.join(__dirname, '..', '.dev-otps.json');
let memory = [];

function dbName() {
  const uriName = (process.env.MONGO_URI || '').match(/\/([^/?]+)(\?.*)?$/);
  return mongoose.connection.name || (uriName ? uriName[1] : '');
}

function isEnabled() {
  return process.env.DEV_OTP_PREVIEW === '1' && !/prod|live|main/i.test(dbName());
}

function record(channel, { to, otp, minutes, purpose = '' }) {
  if (!isEnabled()) return false;
  const entry = { channel, to, otp, minutes, purpose, at: new Date().toISOString() };
  memory.push(entry);
  memory = memory.slice(-50);
  try {
    fs.writeFileSync(FILE, JSON.stringify(memory, null, 2));
  } catch (_) {}
  console.log(`\n[DEV OTP PREVIEW] ${channel} (${purpose}) -> ${to} | OTP: ${otp} | expires in ${minutes} min\n`);
  return true;
}

function latest() {
  if (!isEnabled()) return [];
  try {
    if (fs.existsSync(FILE)) memory = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    else memory = [];
  } catch (_) {
    memory = [];
  }
  return memory.slice(-30);
}

function clear() {
  memory = [];
  try {
    fs.unlinkSync(FILE);
  } catch (_) {}
}

module.exports = { isEnabled, record, latest, clear, FILE };
