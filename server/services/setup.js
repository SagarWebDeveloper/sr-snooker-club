const crypto = require('crypto');
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const AdminSetupState = require('../models/AdminSetupState');
const AdminRegistrationSession = require('../models/AdminRegistrationSession');
const AdminAuthLog = require('../models/AdminAuthLog');
const { generateOtp, hashValue, safeEqual, maskEmail, maskPhone } = require('./otp');
const { sendSetupOtp } = require('./mailer');
const { sendSetupOtpSms } = require('./sms');

const OTP_EXP_MIN = 5;
const SESSION_EXP_MIN = 15;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_RESENDS = 3;
const MAX_ATTEMPTS = 5;
const MAX_REQUESTS_PER_DESTINATION = 3;
const LOCK_TTL_MS = 2 * 60 * 1000;

function newSessionId() {
  return crypto.randomBytes(24).toString('hex');
}

function lockToken() {
  return crypto.randomBytes(24).toString('hex');
}

function reqMeta(req) {
  return {
    ip: req.ip || '',
    userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'].slice(0, 300) : ''
  };
}

async function logEvent({ adminId = null, action, status = 'success', destinationMasked = '', req, meta = {} }) {
  try {
    const m = req ? reqMeta(req) : { ip: '', userAgent: '' };
    await AdminAuthLog.create({
      adminId,
      action,
      channel: 'system',
      status,
      destinationMasked,
      ip: m.ip,
      userAgent: m.userAgent,
      meta
    });
  } catch (e) {
    console.error('Setup audit log failed:', e.message);
  }
}

async function getState() {
  let state = await AdminSetupState.findById('singleton');
  if (!state) {
    try {
      state = await AdminSetupState.create({ _id: 'singleton', setupCompleted: false });
    } catch (e) {
      if (e.code !== 11000) throw e;
      state = await AdminSetupState.findById('singleton');
    }
  }
  return state;
}

async function isSetupRequired() {
  const [state, existingAdmin] = await Promise.all([
    getState(),
    Admin.exists({}).select('_id').lean()
  ]);
  return !(state && state.setupCompleted) && !existingAdmin;
}

async function ensureIndexes() {
  await Promise.all([
    Admin.init(),
    AdminSetupState.init(),
    AdminRegistrationSession.init(),
    AdminAuthLog.init()
  ]);
}

async function verifyOtpAgainstSession(session, channel, otp) {
  const hashField = channel === 'email' ? 'emailOtpHash' : 'mobileOtpHash';
  const expField = channel === 'email' ? 'emailExpiresAt' : 'mobileExpiresAt';
  const attemptField = channel === 'email' ? 'emailAttempts' : 'mobileAttempts';
  const verifiedField = channel === 'email' ? 'emailVerified' : 'mobileVerified';
  const verifiedAtField = channel === 'email' ? 'emailVerifiedAt' : 'mobileVerifiedAt';

  if (session[verifiedField]) return { ok: true, alreadyVerified: true };
  if (!/^\d{6}$/.test(otp)) return { ok: false, error: `Enter the 6-digit ${channel} OTP` };
  if (session[attemptField] >= session.maxAttempts) {
    return { ok: false, blocked: true, error: `Too many invalid ${channel} OTP attempts. Request a new OTP.` };
  }
  if (!session[hashField] || !session[expField] || session[expField] < new Date()) {
    return { ok: false, error: `${channel === 'email' ? 'Email' : 'Mobile'} OTP expired. Resend a new OTP.` };
  }
  if (!safeEqual(session[hashField], hashValue(otp))) {
    session[attemptField] += 1;
    const blocked = session[attemptField] >= session.maxAttempts;
    if (blocked) session.status = 'blocked';
    return { ok: false, blocked, error: blocked ? `Too many invalid ${channel} OTP attempts. Request a new OTP.` : `Invalid ${channel} OTP.` };
  }
  session[verifiedField] = true;
  session[verifiedAtField] = new Date();
  session[hashField] = '';
  session[expField] = null;
  if (session.emailVerified && session.mobileVerified) session.status = 'verifying';
  return { ok: true };
}

async function issueOtpPair(session, { req, isResend = false }) {
  const emailOtp = generateOtp();
  const mobileOtp = generateOtp();
  const now = new Date();
  session.emailOtpHash = hashValue(emailOtp);
  session.mobileOtpHash = hashValue(mobileOtp);
  session.emailExpiresAt = new Date(now.getTime() + OTP_EXP_MIN * 60 * 1000);
  session.mobileExpiresAt = new Date(now.getTime() + OTP_EXP_MIN * 60 * 1000);
  session.emailAttempts = 0;
  session.mobileAttempts = 0;
  session.emailVerified = false;
  session.mobileVerified = false;
  session.emailVerifiedAt = null;
  session.mobileVerifiedAt = null;
  session.status = 'pending';
  session.lastOtpSentAt = now;
  session.expiresAt = new Date(now.getTime() + SESSION_EXP_MIN * 60 * 1000);
  if (isResend) session.resendCount += 1;

  await sendSetupOtp({ to: session.email, otp: emailOtp, minutes: OTP_EXP_MIN });
  await sendSetupOtpSms({ to: session.phone, otp: mobileOtp, minutes: OTP_EXP_MIN });
}

async function requestOtp({ input, req }) {
  if (!(await isSetupRequired())) {
    return { status: 403, body: { success: false, message: 'Owner account setup is not available.' } };
  }

  const m = reqMeta(req);
  const windowStart = new Date(Date.now() - 15 * 60 * 1000);
  const [emailCount, phoneCount] = await Promise.all([
    AdminRegistrationSession.countDocuments({ email: input.email, createdAt: { $gte: windowStart } }),
    AdminRegistrationSession.countDocuments({ phone: input.phone, createdAt: { $gte: windowStart } })
  ]);
  if (emailCount >= MAX_REQUESTS_PER_DESTINATION || phoneCount >= MAX_REQUESTS_PER_DESTINATION) {
    return { status: 429, body: { success: false, message: 'Too many setup requests. Please try again later.' } };
  }

  const passwordHash = await Admin.hashPassword(input.password);
  const session = await AdminRegistrationSession.create({
    sessionId: newSessionId(),
    name: input.name,
    email: input.email,
    phone: input.phone,
    passwordHash,
    expiresAt: new Date(Date.now() + SESSION_EXP_MIN * 60 * 1000),
    status: 'pending',
    ...m
  });

  try {
    await issueOtpPair(session, { req, isResend: false });
    await session.save();
    await logEvent({
      action: 'setup_otp_requested',
      status: 'success',
      destinationMasked: `${maskEmail(session.email)} / ${maskPhone(session.phone)}`,
      req,
      meta: { sessionId: session.sessionId }
    });
    return {
      status: 200,
      body: {
        success: true,
        sessionId: session.sessionId,
        expiresInMinutes: OTP_EXP_MIN,
        emailMasked: maskEmail(session.email),
        phoneMasked: maskPhone(session.phone)
      }
    };
  } catch (err) {
    session.status = 'failed';
    await session.save();
    await logEvent({
      action: 'setup_otp_requested',
      status: 'failure',
      destinationMasked: `${maskEmail(session.email)} / ${maskPhone(session.phone)}`,
      req,
      meta: { sessionId: session.sessionId, error: String(err.message).slice(0, 200) }
    });
    return {
      status: err.status === 503 ? 503 : 502,
      body: { success: false, message: err.status === 503 ? err.message : 'Could not send verification OTPs. Please try again.' }
    };
  }
}

async function resendOtp({ sessionId, channel, req }) {
  if (!(await isSetupRequired())) {
    return { status: 403, body: { success: false, message: 'Owner account setup is not available.' } };
  }
  const session = await AdminRegistrationSession.findOne({ sessionId, status: { $in: ['pending', 'verifying'] } });
  if (!session || session.expiresAt < new Date()) {
    return { status: 400, body: { success: false, message: 'Setup session expired. Start again.' } };
  }
  if (channel && !['email', 'mobile'].includes(channel)) {
    return { status: 400, body: { success: false, message: 'Invalid channel' } };
  }
  if (session.lastOtpSentAt && Date.now() - session.lastOtpSentAt.getTime() < RESEND_COOLDOWN_MS) {
    const seconds = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - session.lastOtpSentAt.getTime())) / 1000);
    return { status: 429, body: { success: false, message: `Please wait ${seconds}s before resending OTPs.` } };
  }
  if (session.resendCount >= session.maxResends) {
    return { status: 429, body: { success: false, message: 'Maximum OTP resends reached. Start setup again.' } };
  }

  try {
    await issueOtpPair(session, { req, isResend: true });
    await session.save();
    await logEvent({
      action: 'setup_otp_resent',
      status: 'success',
      destinationMasked: `${maskEmail(session.email)} / ${maskPhone(session.phone)}`,
      req,
      meta: { sessionId: session.sessionId, channel: channel || 'both' }
    });
    return {
      status: 200,
      body: { success: true, message: 'New OTPs sent.', expiresInMinutes: OTP_EXP_MIN }
    };
  } catch (err) {
    session.status = 'failed';
    await session.save();
    await logEvent({
      action: 'setup_otp_resent',
      status: 'failure',
      destinationMasked: `${maskEmail(session.email)} / ${maskPhone(session.phone)}`,
      req,
      meta: { sessionId: session.sessionId, error: String(err.message).slice(0, 200) }
    });
    return {
      status: err.status === 503 ? 503 : 502,
      body: { success: false, message: err.status === 503 ? err.message : 'Could not resend OTPs. Please try again.' }
    };
  }
}

async function supportsTransactions() {
  try {
    const topology = mongoose.connection.client?.topology?.description?.type;
    return topology === 'ReplicaSetWithPrimary' || topology === 'Sharded';
  } catch (e) {
    return false;
  }
}

async function createAdminAtomically(session, req) {
  await getState();
  const token = lockToken();
  const now = new Date();

  const acquired = await AdminSetupState.findOneAndUpdate(
    {
      _id: 'singleton',
      setupCompleted: false,
      $or: [{ lockExpiresAt: null }, { lockExpiresAt: { $lte: now } }]
    },
    { $set: { lockToken: token, lockExpiresAt: new Date(now.getTime() + LOCK_TTL_MS) } },
    { new: true }
  );
  if (!acquired) {
    return { status: 409, body: { success: false, message: 'Setup is unavailable or already in progress.' } };
  }

  const releaseLock = () =>
    AdminSetupState.updateOne({ _id: 'singleton', lockToken: token }, { $unset: { lockToken: '', lockExpiresAt: '' } });

  try {
    if (!(await isSetupRequired())) {
      await releaseLock();
      return { status: 403, body: { success: false, message: 'Owner account setup is not available.' } };
    }

    const freshSession = await AdminRegistrationSession.findOne({ sessionId: session.sessionId });
    if (!freshSession || freshSession.status === 'completed' || freshSession.expiresAt < new Date()) {
      await releaseLock();
      return { status: 400, body: { success: false, message: 'Setup session expired. Start again.' } };
    }

    const doCreate = async (mongoSession) => {
      const opts = mongoSession ? { session: mongoSession } : {};
      const [admin] = await Admin.create(
        [
          {
            name: freshSession.name,
            email: freshSession.email,
            phone: freshSession.phone,
            password: freshSession.passwordHash,
            role: 'admin',
            emailVerified: true,
            mobileVerified: true
          }
        ],
        opts
      );
      await AdminSetupState.updateOne(
        { _id: 'singleton', lockToken: token, setupCompleted: false },
        { $set: { setupCompleted: true, completedAt: new Date(), completedBy: admin._id, lockToken: null, lockExpiresAt: null } },
        opts
      );
      await AdminRegistrationSession.updateOne(
        { _id: freshSession._id },
        { $set: { status: 'completed', emailVerified: true, mobileVerified: true } },
        opts
      );
      await AdminAuthLog.create(
        [
          {
            adminId: admin._id,
            action: 'admin_registered',
            channel: 'system',
            status: 'success',
            destinationMasked: `${maskEmail(admin.email)} / ${maskPhone(admin.phone)}`,
            ip: reqMeta(req).ip,
            userAgent: reqMeta(req).userAgent,
            meta: { sessionId: freshSession.sessionId }
          }
        ],
        opts
      );
      return admin;
    };

    let admin;
    if (await supportsTransactions()) {
      const txSession = await mongoose.startSession();
      try {
        admin = await txSession.withTransaction(() => doCreate(txSession));
      } finally {
        await txSession.endSession();
      }
    } else {
      admin = await doCreate(null);
    }

    const jwt = require('jsonwebtoken');
    const jwtToken = jwt.sign(
      { id: admin._id, email: admin.email, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );
    return {
      status: 201,
      body: {
        success: true,
        message: 'Owner account created successfully.',
        token: jwtToken,
        admin: {
          id: String(admin._id),
          name: admin.name,
          email: admin.email,
          phone: admin.phone || '',
          avatar: '',
          address: '',
          shopNumber: '',
          emergencyContact: '',
          tagline: '',
          bio: '',
          quote: '',
          role: admin.role
        }
      }
    };
  } catch (err) {
    await releaseLock().catch(() => {});
    await logEvent({
      action: 'admin_registered',
      status: 'failure',
      destinationMasked: `${maskEmail(session.email)} / ${maskPhone(session.phone)}`,
      req,
      meta: { sessionId: session.sessionId, error: String(err.message).slice(0, 200) }
    });
    if (err.code === 11000) {
      return { status: 409, body: { success: false, message: 'This email or mobile number is already registered.' } };
    }
    return { status: 500, body: { success: false, message: 'Could not complete setup. Please try again.' } };
  }
}

async function verifyAndCreate({ sessionId, emailOtp, mobileOtp, req }) {
  const session = await AdminRegistrationSession.findOne({ sessionId });
  if (!session || session.expiresAt < new Date()) {
    return { status: 400, body: { success: false, message: 'Setup session expired. Start again.' } };
  }
  if (session.status === 'completed') {
    return { status: 403, body: { success: false, message: 'Owner account setup is not available.' } };
  }
  if (!['pending', 'verifying'].includes(session.status)) {
    return { status: 400, body: { success: false, message: 'This setup session is no longer valid. Start again.' } };
  }

  const results = [];
  if (emailOtp !== undefined && emailOtp !== null && emailOtp !== '') {
    results.push(await verifyOtpAgainstSession(session, 'email', String(emailOtp).trim()));
  }
  if (mobileOtp !== undefined && mobileOtp !== null && mobileOtp !== '') {
    results.push(await verifyOtpAgainstSession(session, 'mobile', String(mobileOtp).trim()));
  }

  const failure = results.find((r) => !r.ok);
  await session.save();

  if (failure) {
    await logEvent({
      action: 'setup_otp_failed',
      status: 'failure',
      destinationMasked: `${maskEmail(session.email)} / ${maskPhone(session.phone)}`,
      req,
      meta: { sessionId: session.sessionId, reason: failure.error }
    });
    return {
      status: failure.blocked ? 429 : 400,
      body: {
        success: false,
        message: failure.error,
        emailVerified: session.emailVerified,
        mobileVerified: session.mobileVerified
      }
    };
  }

  if (!session.emailVerified || !session.mobileVerified) {
    return {
      status: 200,
      body: {
        success: true,
        complete: false,
        message: 'OTP verified.',
        emailVerified: session.emailVerified,
        mobileVerified: session.mobileVerified
      }
    };
  }

  return createAdminAtomically(session, req);
}

module.exports = {
  OTP_EXP_MIN,
  SESSION_EXP_MIN,
  RESEND_COOLDOWN_MS,
  MAX_RESENDS,
  MAX_ATTEMPTS,
  isSetupRequired,
  ensureIndexes,
  requestOtp,
  resendOtp,
  verifyAndCreate
};
