const crypto = require('crypto');
const express = require('express');
const jwt = require('jsonwebtoken');
const Branch = require('./models/Branch');
const Enquiry = require('./models/Enquiry');
const Booking = require('./models/Booking');
const Admin = require('./models/Admin');
const Player = require('./models/Player');
const GalleryImage = require('./models/GalleryImage');
const PasswordResetOtp = require('./models/PasswordResetOtp');
const AdminAuthLog = require('./models/AdminAuthLog');
const AdminAccess = require('./models/AdminAccess');
const requireAdmin = require('./middleware/auth');
const { generateOtp, hashValue, safeEqual, maskEmail, maskPhone, normalizePhone } = require('./services/otp');
const { sendPasswordResetOtp } = require('./services/mailer');
const { sendPasswordResetOtpSms } = require('./services/sms');
const { signGateToken, requireAdminGate, isConfigured: gateConfigured } = require('./services/adminGate');
const devOtp = require('./services/devOtp');
const {
  validateFullName,
  validateEmail,
  validateIndianMobile
} = require('./services/validation');

const router = express.Router();
const OTP_EXP_MIN = 10;
const RESET_EXP_MIN = 15;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;
const GENERIC_OTP_MSG = 'If an admin account matches those details, an OTP has been sent.';

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const num = (v) => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const slugify = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now().toString(36);

const publicProfileFields = ['name', 'email', 'avatar', 'tagline', 'bio', 'quote', 'address', 'shopNumber', 'phone'];

function profilePayload(admin) {
  return {
    id: String(admin._id),
    name: admin.name || '',
    email: admin.email || '',
    phone: admin.phone || '',
    avatar: admin.avatar || '',
    address: admin.address || '',
    shopNumber: admin.shopNumber || '',
    emergencyContact: admin.emergencyContact || '',
    tagline: admin.tagline || '',
    bio: admin.bio || '',
    quote: admin.quote || '',
    role: admin.role || 'admin'
  };
}

function publicProfilePayload(admin) {
  const full = profilePayload(admin);
  const out = {};
  publicProfileFields.forEach((key) => { out[key] = full[key]; });
  return out;
}

function cleanText(value, max, label) {
  const s = str(value);
  if (s.length > max) throw Object.assign(new Error(`${label} must be ${max} characters or fewer`), { status: 400 });
  return s;
}

function cleanImage(value, required = false) {
  const s = str(value);
  if (!s) {
    if (required) throw Object.assign(new Error('Please upload an image'), { status: 400 });
    return '';
  }
  if (s.length > 2500000) throw Object.assign(new Error('Image must be under 2 MB'), { status: 400 });
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(s)) return s;
  if (/^https?:\/\/\S+$/i.test(s) && s.length <= 1000) return s;
  throw Object.assign(new Error('Please upload a PNG, JPG, WebP or GIF image'), { status: 400 });
}

function branchInput(b = {}) {
  return {
    name: str(b.name),
    image: cleanImage(b.image),
    address: str(b.address),
    phone: str(b.phone),
    whatsapp: str(b.whatsapp),
    openingHours: str(b.openingHours),
    snookerTables: Math.max(0, Number(b.snookerTables) || 0),
    poolTables: Math.max(0, Number(b.poolTables) || 0),
    latitude: num(b.latitude),
    longitude: num(b.longitude),
    description: str(b.description)
  };
}

function reqMeta(req) {
  return { ip: req.ip || '', userAgent: str(req.headers['user-agent']).slice(0, 300) };
}

async function logAuth({ adminId = null, action, channel = '', status = 'success', destinationMasked = '', req, meta = {} }) {
  try {
    const m = req ? reqMeta(req) : { ip: '', userAgent: '' };
    await AdminAuthLog.create({ adminId, action, channel, status, destinationMasked, ip: m.ip, userAgent: m.userAgent, meta });
  } catch (e) {
    console.error('Auth log failed:', e.message);
  }
}

function signResetToken(adminId, otpId) {
  return jwt.sign({ id: String(adminId), otpId: String(otpId), purpose: 'admin-password-reset' }, process.env.JWT_SECRET, {
    expiresIn: `${RESET_EXP_MIN}m`
  });
}

function verifyResetToken(token) {
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  if (payload.purpose !== 'admin-password-reset' || !payload.id || !payload.otpId) {
    const err = new Error('Invalid reset session');
    err.status = 401;
    throw err;
  }
  return payload;
}

async function findAdminForReset({ channel, email, phone }) {
  if (channel === 'email') {
    const e = str(email).toLowerCase();
    if (!isEmail(e)) return { error: 'Valid email is required' };
    const admin = await Admin.findOne({ email: e });
    return { admin, destination: e, destinationMasked: maskEmail(e) };
  }
  if (channel === 'mobile') {
    const p = normalizePhone(phone);
    if (p.length < 8) return { error: 'Valid mobile number is required' };
    const admin = await Admin.findOne({ phone: p });
    return { admin, destination: p, destinationMasked: maskPhone(p) };
  }
  return { error: 'Invalid channel' };
}

async function verifyAccessKey(input) {
  const key = str(input);
  if (!key) return false;
  const dbConfigured = await gateConfigured();
  if (dbConfigured) return AdminAccess.verifyKey(key);
  const envKey = str(process.env.ADMIN_ACCESS_KEY);
  return !!envKey && safeEqual(hashValue(envKey), hashValue(key));
}

// ---------- ADMIN ACCESS GATE ----------
router.get('/auth/admin-gate/status', wrap(async (req, res) => {
  const configured = (await gateConfigured()) || !!str(process.env.ADMIN_ACCESS_KEY);
  res.json({ success: true, configured });
}));

router.post('/auth/admin-gate/verify', wrap(async (req, res) => {
  const configured = (await gateConfigured()) || !!str(process.env.ADMIN_ACCESS_KEY);
  if (!configured) {
    return res.status(503).json({ success: false, message: 'Admin access key is not configured. Ask the developer/owner to set it.' });
  }
  let ok = false;
  try {
    ok = await verifyAccessKey(req.body.accessKey);
  } catch (e) {
    await logAuth({ action: 'admin_gate_failed', channel: 'system', status: 'failure', req, meta: { reason: 'verify_error' } });
    return res.status(401).json({ success: false, message: 'You are not authorised to access this' });
  }
  if (!ok) {
    await logAuth({ action: 'admin_gate_failed', channel: 'system', status: 'failure', req });
    return res.status(401).json({ success: false, message: 'You are not authorised to access this' });
  }
  await logAuth({ action: 'admin_gate_verified', channel: 'system', status: 'success', req });
  res.json({ success: true, gateToken: signGateToken(), expiresInMinutes: 15 });
}));

// ---------- DEV-ONLY OTP PREVIEW ----------
router.get('/auth/dev-otps', wrap(async (req, res) => {
  if (!devOtp.isEnabled()) return res.status(404).json({ success: false, message: 'Not found' });
  const all = devOtp.latest().slice().reverse();
  res.json({
    success: true,
    devPreview: true,
    email: all.find((x) => x.channel === 'email' && x.purpose === 'admin-setup') || null,
    mobile: all.find((x) => x.channel === 'mobile' && x.purpose === 'admin-setup') || null,
    reset: all.find((x) => x.purpose === 'password-reset') || null
  });
}));

// ---------- AUTH ----------
router.post('/auth/login', requireAdminGate, wrap(async (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  const admin = await Admin.findOne({ email });
  if (!admin || !(await admin.comparePassword(password))) {
    await logAuth({ adminId: admin ? admin._id : null, action: 'login', channel: 'system', status: 'failure', destinationMasked: maskEmail(email), req });
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const token = jwt.sign(
    { id: admin._id, email: admin.email, role: admin.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
  await logAuth({ adminId: admin._id, action: 'login', channel: 'system', status: 'success', destinationMasked: maskEmail(admin.email), req });
  res.json({ token, admin: profilePayload(admin) });
}));

router.get('/auth/me', requireAdmin, wrap(async (req, res) => {
  const admin = await Admin.findById(req.admin.id);
  if (!admin) return res.status(404).json({ message: 'Admin account not found' });
  res.json({ success: true, admin: profilePayload(admin) });
}));

router.put('/auth/profile', requireAdmin, wrap(async (req, res) => {
  const admin = await Admin.findById(req.admin.id);
  if (!admin) return res.status(404).json({ message: 'Admin account not found' });
  if (Object.prototype.hasOwnProperty.call(req.body, 'email') &&
      str(req.body.email).toLowerCase() !== admin.email) {
    return res.status(400).json({ message: 'Email cannot be changed' });
  }
  const b = req.body || {};
  if (Object.prototype.hasOwnProperty.call(b, 'name')) {
    const nameResult = validateFullName(b.name);
    if (nameResult.error) return res.status(400).json({ message: nameResult.error });
    admin.name = nameResult.value;
  }
  if (Object.prototype.hasOwnProperty.call(b, 'phone')) {
    if (str(b.phone)) {
      const phoneResult = validateIndianMobile(b.phone);
      if (phoneResult.error) return res.status(400).json({ message: phoneResult.error });
      admin.phone = phoneResult.value;
    } else {
      admin.phone = '';
    }
  }
  if (Object.prototype.hasOwnProperty.call(b, 'avatar')) admin.avatar = cleanImage(b.avatar);
  if (Object.prototype.hasOwnProperty.call(b, 'address')) admin.address = cleanText(b.address, 300, 'Address');
  if (Object.prototype.hasOwnProperty.call(b, 'shopNumber')) admin.shopNumber = cleanText(b.shopNumber, 60, 'Shop number');
  if (Object.prototype.hasOwnProperty.call(b, 'emergencyContact')) admin.emergencyContact = cleanText(b.emergencyContact, 120, 'Emergency contact');
  if (Object.prototype.hasOwnProperty.call(b, 'tagline')) admin.tagline = cleanText(b.tagline, 200, 'Tagline');
  if (Object.prototype.hasOwnProperty.call(b, 'bio')) admin.bio = cleanText(b.bio, 1200, 'Bio');
  if (Object.prototype.hasOwnProperty.call(b, 'quote')) admin.quote = cleanText(b.quote, 300, 'Quote');
  await admin.save();
  await AdminAuthLog.create({
    adminId: admin._id,
    action: 'profile_updated',
    channel: 'system',
    status: 'success',
    ip: req.ip
  });
  res.json({ success: true, message: 'Profile updated.', admin: profilePayload(admin) });
}));

router.get('/owner/profile', wrap(async (req, res) => {
  const admin = await Admin.findOne().sort({ createdAt: 1 });
  res.json({ success: true, owner: admin ? publicProfilePayload(admin) : null });
}));

router.post('/auth/forgot-password', requireAdminGate, wrap(async (req, res) => {
  const channel = str(req.body.channel) === 'mobile' ? 'mobile' : str(req.body.channel) === 'email' ? 'email' : '';
  const { admin, destination, destinationMasked, error } = await findAdminForReset({ channel, email: req.body.email, phone: req.body.phone });
  if (error) return res.status(400).json({ message: error });

  const generic = { message: GENERIC_OTP_MSG, channel, destinationMasked, expiresInMinutes: OTP_EXP_MIN };

  if (!admin) {
    await logAuth({ adminId: null, action: 'otp_requested', channel, status: 'failure', destinationMasked, req, meta: { reason: 'account_not_found' } });
    return res.json(generic);
  }

  if (channel === 'mobile' && !admin.phone) {
    await logAuth({ adminId: admin._id, action: 'otp_requested', channel, status: 'failure', destinationMasked, req, meta: { reason: 'mobile_not_set' } });
    return res.json(generic);
  }

  const recent = await PasswordResetOtp.findOne({ adminId: admin._id, channel, status: 'pending', createdAt: { $gt: new Date(Date.now() - RESEND_COOLDOWN_MS) } });
  if (recent) {
    return res.status(429).json({ message: 'Please wait a minute before requesting another OTP.' });
  }

  await PasswordResetOtp.updateMany({ adminId: admin._id, channel, status: { $in: ['pending', 'verified'] } }, { $set: { status: 'expired' } });

  const otp = generateOtp();
  const record = await PasswordResetOtp.create({
    adminId: admin._id,
    channel,
    destinationMasked,
    destinationHash: hashValue(destination),
    otpHash: hashValue(otp),
    expiresAt: new Date(Date.now() + OTP_EXP_MIN * 60 * 1000),
    maxAttempts: MAX_ATTEMPTS,
    status: 'pending',
    ...reqMeta(req)
  });

  try {
    if (channel === 'email') await sendPasswordResetOtp({ to: destination, otp, minutes: OTP_EXP_MIN });
    else await sendPasswordResetOtpSms({ to: destination, otp, minutes: OTP_EXP_MIN });
    await logAuth({ adminId: admin._id, action: 'otp_requested', channel, status: 'success', destinationMasked, req, meta: { otpId: record._id } });
    return res.json(generic);
  } catch (err) {
    record.status = 'failed';
    record.lastError = err.message.slice(0, 200);
    await record.save();
    await logAuth({ adminId: admin._id, action: 'otp_requested', channel, status: 'failure', destinationMasked, req, meta: { error: err.message } });
    return res.status(err.status || 500).json({ message: err.status === 503 ? err.message : 'Could not send OTP right now. Please try again later.' });
  }
}));

router.post('/auth/verify-otp', requireAdminGate, wrap(async (req, res) => {
  const channel = str(req.body.channel) === 'mobile' ? 'mobile' : str(req.body.channel) === 'email' ? 'email' : '';
  const otp = str(req.body.otp);
  const { admin, destinationMasked, error } = await findAdminForReset({ channel, email: req.body.email, phone: req.body.phone });
  if (error) return res.status(400).json({ message: error });
  if (!/^\d{6}$/.test(otp)) return res.status(400).json({ message: 'Enter the 6-digit OTP' });
  if (!admin) return res.status(400).json({ message: 'Invalid OTP or request.' });

  const record = await PasswordResetOtp.findOne({ adminId: admin._id, channel, status: 'pending' }).sort({ createdAt: -1 });
  if (!record) return res.status(400).json({ message: 'Invalid or expired OTP. Request a new one.' });
  if (record.expiresAt < new Date()) {
    record.status = 'expired';
    await record.save();
    await logAuth({ adminId: admin._id, action: 'otp_failed', channel, status: 'failure', destinationMasked, req, meta: { reason: 'expired' } });
    return res.status(400).json({ message: 'OTP expired. Request a new one.' });
  }
  if (record.attempts >= record.maxAttempts) {
    record.status = 'blocked';
    await record.save();
    return res.status(429).json({ message: 'Too many invalid attempts. Request a new OTP.' });
  }
  if (!safeEqual(record.otpHash, hashValue(otp))) {
    record.attempts += 1;
    if (record.attempts >= record.maxAttempts) record.status = 'blocked';
    await record.save();
    await logAuth({ adminId: admin._id, action: 'otp_failed', channel, status: 'failure', destinationMasked, req, meta: { reason: 'invalid_otp', attempts: record.attempts } });
    return res.status(400).json({ message: 'Invalid OTP.' });
  }

  record.status = 'verified';
  const resetToken = signResetToken(admin._id, record._id);
  record.resetTokenHash = hashValue(resetToken);
  record.resetTokenExpiresAt = new Date(Date.now() + RESET_EXP_MIN * 60 * 1000);
  await record.save();
  await logAuth({ adminId: admin._id, action: 'otp_verified', channel, status: 'success', destinationMasked, req, meta: { otpId: record._id } });
  res.json({ message: 'OTP verified.', resetToken, expiresInMinutes: RESET_EXP_MIN });
}));

router.post('/auth/reset-password', requireAdminGate, wrap(async (req, res) => {
  const resetToken = str(req.body.resetToken);
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
  const confirmPassword = typeof req.body.confirmPassword === 'string' ? req.body.confirmPassword : '';
  if (!resetToken) return res.status(400).json({ message: 'Reset session is missing. Verify OTP again.' });
  if (newPassword.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters.' });
  if (newPassword !== confirmPassword) return res.status(400).json({ message: 'Passwords do not match.' });

  let payload;
  try { payload = verifyResetToken(resetToken); } catch (e) {
    return res.status(401).json({ message: 'Reset session expired or invalid. Please verify OTP again.' });
  }

  const record = await PasswordResetOtp.findById(payload.otpId);
  if (!record || String(record.adminId) !== String(payload.id)) {
    return res.status(401).json({ message: 'Reset session is invalid. Please verify OTP again.' });
  }
  if (!['verified', 'pending'].includes(record.status) || !record.resetTokenHash) {
    return res.status(400).json({ message: 'This reset request is no longer valid. Request a new OTP.' });
  }
  if (record.resetTokenExpiresAt < new Date()) {
    record.status = 'expired';
    await record.save();
    return res.status(401).json({ message: 'Reset session expired. Request a new OTP.' });
  }
  if (!safeEqual(record.resetTokenHash, hashValue(resetToken))) {
    return res.status(401).json({ message: 'Reset session is invalid. Please verify OTP again.' });
  }

  const admin = await Admin.findById(record.adminId);
  if (!admin) return res.status(404).json({ message: 'Admin account not found.' });

  admin.password = newPassword;
  await admin.save();

  record.status = 'consumed';
  record.consumedAt = new Date();
  record.resetTokenHash = '';
  await record.save();
  await PasswordResetOtp.updateMany(
    { adminId: admin._id, _id: { $ne: record._id }, status: { $in: ['pending', 'verified'] } },
    { $set: { status: 'expired' } }
  );

  await logAuth({ adminId: admin._id, action: 'password_reset', channel: record.channel, status: 'success', destinationMasked: record.destinationMasked, req, meta: { otpId: record._id } });
  res.json({ message: 'Password reset successful. Please login with your new password.' });
}));

// ---------- BRANCHES ----------
router.get('/branches', wrap(async (req, res) => {
  const branches = await Branch.find().sort({ createdAt: 1 });
  res.json(branches);
}));

router.post('/branches', requireAdmin, wrap(async (req, res) => {
  const data = branchInput(req.body);
  if (!data.name || !data.address) return res.status(400).json({ message: 'Name and address are required' });
  data.slug = slugify(data.name);
  const branch = await Branch.create(data);
  res.status(201).json(branch);
}));

router.put('/branches/:id', requireAdmin, wrap(async (req, res) => {
  const data = branchInput(req.body);
  if (!data.name || !data.address) return res.status(400).json({ message: 'Name and address are required' });
  const branch = await Branch.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!branch) return res.status(404).json({ message: 'Branch not found' });
  res.json(branch);
}));

router.delete('/branches/:id', requireAdmin, wrap(async (req, res) => {
  const branch = await Branch.findByIdAndDelete(req.params.id);
  if (!branch) return res.status(404).json({ message: 'Branch not found' });
  res.json({ message: 'Branch deleted' });
}));

// ---------- PLAYERS ----------
function playerInput(p = {}) {
  return {
    name: str(p.name),
    category: p.category === 'champion' ? 'champion' : 'player',
    chip: str(p.chip),
    badge: str(p.badge),
    title: str(p.title),
    specialty: str(p.specialty),
    photo: cleanImage(p.photo),
    rank: str(p.rank),
    trophies: Math.max(0, Number(p.trophies) || 0),
    highestBreak: Math.max(0, Number(p.highestBreak) || 0),
    matchesWon: Math.max(0, Number(p.matchesWon) || 0),
    bio: str(p.bio),
    quote: str(p.quote),
    transparentPortrait: !!p.transparentPortrait
  };
}

router.get('/players', wrap(async (req, res) => {
  const players = await Player.find().sort({ category: 1, createdAt: 1 });
  res.json(players);
}));

router.post('/players', requireAdmin, wrap(async (req, res) => {
  const data = playerInput(req.body);
  if (!data.name) return res.status(400).json({ message: 'Name is required' });
  data.code = 'SR-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  const player = await Player.create(data);
  res.status(201).json(player);
}));

router.put('/players/:id', requireAdmin, wrap(async (req, res) => {
  const data = playerInput(req.body);
  if (!data.name) return res.status(400).json({ message: 'Name is required' });
  const player = await Player.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!player) return res.status(404).json({ message: 'Player not found' });
  res.json(player);
}));

router.delete('/players/:id', requireAdmin, wrap(async (req, res) => {
  const player = await Player.findByIdAndDelete(req.params.id);
  if (!player) return res.status(404).json({ message: 'Player not found' });
  res.json({ message: 'Player deleted' });
}));

// ---------- GALLERY ----------
router.get('/gallery', wrap(async (req, res) => {
  const items = await GalleryImage.find().sort({ createdAt: -1 });
  res.json(items);
}));

router.post('/gallery', requireAdmin, wrap(async (req, res) => {
  const image = cleanImage(req.body.image, true);
  const title = cleanText(req.body.title, 120, 'Caption');
  const item = await GalleryImage.create({ image, title });
  res.status(201).json(item);
}));

router.put('/gallery/:id', requireAdmin, wrap(async (req, res) => {
  const updates = {};
  if (Object.prototype.hasOwnProperty.call(req.body, 'title')) updates.title = cleanText(req.body.title, 120, 'Caption');
  if (Object.prototype.hasOwnProperty.call(req.body, 'image')) updates.image = cleanImage(req.body.image, true);
  const item = await GalleryImage.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!item) return res.status(404).json({ message: 'Image not found' });
  res.json(item);
}));

router.delete('/gallery/:id', requireAdmin, wrap(async (req, res) => {
  const item = await GalleryImage.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ message: 'Image not found' });
  res.json({ message: 'Image deleted' });
}));

// ---------- ENQUIRIES ----------
router.post('/enquiries', wrap(async (req, res) => {
  const website = str(req.body.website);
  if (website) return res.status(400).json({ message: 'Invalid submission' });

  const data = {
    name: str(req.body.name),
    email: str(req.body.email).toLowerCase(),
    phone: str(req.body.phone),
    message: str(req.body.message),
    branch: str(req.body.branch),
    service: str(req.body.service),
    preferredTime: str(req.body.preferredTime)
  };

  if (!data.name || data.name.length > 100) {
    return res.status(400).json({ message: 'Please enter your name (max 100 characters)' });
  }
  if (!isEmail(data.email)) {
    return res.status(400).json({ message: 'Please enter a valid email address' });
  }
  if (data.phone && data.phone.length > 20) {
    return res.status(400).json({ message: 'Please enter a valid phone number' });
  }
  if (data.message.length < 5 || data.message.length > 1000) {
    return res.status(400).json({ message: 'Message must be between 5 and 1000 characters' });
  }
  if (data.service.length > 80) return res.status(400).json({ message: 'Invalid service selection' });
  if (data.preferredTime.length > 80) return res.status(400).json({ message: 'Preferred time is too long' });

  const enquiry = await Enquiry.create(data);
  res.status(201).json({ message: 'Thank you! We will contact you soon.', id: enquiry._id });
}));

router.get('/enquiries', requireAdmin, wrap(async (req, res) => {
  const enquiries = await Enquiry.find().sort({ createdAt: -1 });
  res.json(enquiries);
}));

router.patch('/enquiries/:id', requireAdmin, wrap(async (req, res) => {
  const status = str(req.body.status);
  if (!['new', 'read', 'closed'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!enquiry) return res.status(404).json({ message: 'Enquiry not found' });
  res.json(enquiry);
}));

router.delete('/enquiries/:id', requireAdmin, wrap(async (req, res) => {
  const enquiry = await Enquiry.findByIdAndDelete(req.params.id);
  if (!enquiry) return res.status(404).json({ message: 'Enquiry not found' });
  res.json({ message: 'Enquiry deleted' });
}));

// ---------- BOOKINGS ----------
router.post('/bookings', wrap(async (req, res) => {
  const website = str(req.body.website);
  if (website) return res.status(400).json({ message: 'Invalid submission' });

  const data = {
    name: str(req.body.name),
    phone: str(req.body.phone),
    email: str(req.body.email).toLowerCase(),
    branch: str(req.body.branch),
    tableType: str(req.body.tableType),
    players: str(req.body.players),
    preferredTime: str(req.body.preferredTime),
    message: str(req.body.message)
  };

  if (!data.name || data.name.length > 100) {
    return res.status(400).json({ message: 'Please enter your name (max 100 characters)' });
  }
  if (!data.phone || data.phone.length > 20) {
    return res.status(400).json({ message: 'Please enter a valid mobile / WhatsApp number' });
  }
  if (data.email && !isEmail(data.email)) {
    return res.status(400).json({ message: 'Please enter a valid email address' });
  }
  if (data.message.length > 1000) {
    return res.status(400).json({ message: 'Message is too long' });
  }
  if (data.branch.length > 120 || data.tableType.length > 80 || data.players.length > 40 || data.preferredTime.length > 80) {
    return res.status(400).json({ message: 'Invalid booking details' });
  }

  const booking = await Booking.create(data);
  res.status(201).json({ message: 'Table request sent! We will confirm shortly.', id: booking._id });
}));

router.get('/bookings', requireAdmin, wrap(async (req, res) => {
  const bookings = await Booking.find().sort({ createdAt: -1 });
  res.json(bookings);
}));

router.patch('/bookings/:id', requireAdmin, wrap(async (req, res) => {
  const status = str(req.body.status);
  if (!['new', 'read', 'closed'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const booking = await Booking.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  res.json(booking);
}));

router.delete('/bookings/:id', requireAdmin, wrap(async (req, res) => {
  const booking = await Booking.findByIdAndDelete(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  res.json({ message: 'Booking deleted' });
}));

// ---------- STATS ----------
router.get('/stats', requireAdmin, wrap(async (req, res) => {
  const [branches, players, champions, enquiries, newEnquiries, bookings, newBookings, branchDocs] = await Promise.all([
    Branch.countDocuments(),
    Player.countDocuments(),
    Player.countDocuments({ category: 'champion' }),
    Enquiry.countDocuments(),
    Enquiry.countDocuments({ status: 'new' }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'new' }),
    Branch.find().select('snookerTables poolTables')
  ]);
  const snookerTables = branchDocs.reduce((sum, b) => sum + (b.snookerTables || 0), 0);
  const poolTables = branchDocs.reduce((sum, b) => sum + (b.poolTables || 0), 0);
  res.json({
    branches,
    players,
    champions,
    squad: Math.max(0, players - champions),
    snookerTables,
    poolTables,
    enquiries,
    newEnquiries,
    bookings,
    newBookings
  });
}));

module.exports = router;
