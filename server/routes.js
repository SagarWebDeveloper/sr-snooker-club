const express = require('express');
const jwt = require('jsonwebtoken');
const Branch = require('./models/Branch');
const Enquiry = require('./models/Enquiry');
const Admin = require('./models/Admin');
const Player = require('./models/Player');
const requireAdmin = require('./middleware/auth');

const router = express.Router();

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

function branchInput(b = {}) {
  return {
    name: str(b.name),
    image: str(b.image),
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

// ---------- AUTH ----------
router.post('/auth/login', wrap(async (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  const admin = await Admin.findOne({ email });
  if (!admin || !(await admin.comparePassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const token = jwt.sign(
    { id: admin._id, email: admin.email, role: admin.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
  res.json({ token, admin: { name: admin.name, email: admin.email } });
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
    title: str(p.title),
    specialty: str(p.specialty),
    photo: str(p.photo),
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

// ---------- ENQUIRIES ----------
router.post('/enquiries', wrap(async (req, res) => {
  const data = {
    name: str(req.body.name),
    email: str(req.body.email).toLowerCase(),
    phone: str(req.body.phone),
    message: str(req.body.message),
    branch: str(req.body.branch)
  };

  if (!data.name || data.name.length > 100) {
    return res.status(400).json({ message: 'Please enter your name (max 100 characters)' });
  }
  if (!isEmail(data.email)) {
    return res.status(400).json({ message: 'Please enter a valid email address' });
  }
  if (data.message.length < 5 || data.message.length > 1000) {
    return res.status(400).json({ message: 'Message must be between 5 and 1000 characters' });
  }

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

// ---------- STATS ----------
router.get('/stats', requireAdmin, wrap(async (req, res) => {
  const [branches, players, enquiries, newEnquiries] = await Promise.all([
    Branch.countDocuments(),
    Player.countDocuments(),
    Enquiry.countDocuments(),
    Enquiry.countDocuments({ status: 'new' })
  ]);
  res.json({ branches, players, enquiries, newEnquiries });
}));

module.exports = router;
