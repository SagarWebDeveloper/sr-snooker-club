const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/;
const NAME_SHAPE = /^[\p{L}\p{M}][\p{L}\p{M}\s'.-]*$/u;
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function normalizeName(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim();
}

function validateFullName(value) {
  const name = normalizeName(value);
  if (!name) return { error: 'Full name is required' };
  if (CONTROL_CHARS.test(name)) return { error: 'Full name contains invalid characters' };
  if (name.length < 2) return { error: 'Full name must be at least 2 characters' };
  if (name.length > 60) return { error: 'Full name must be at most 60 characters' };
  if (!NAME_SHAPE.test(name)) return { error: 'Full name contains invalid characters' };
  return { value: name };
}

function normalizeEmail(value) {
  if (typeof value !== 'string') return '';
  return value.trim().toLowerCase();
}

function validateEmail(value) {
  const email = normalizeEmail(value);
  if (!email) return { error: 'Email address is required' };
  if (email.length > 254) return { error: 'Email address is too long' };
  const local = email.split('@')[0];
  if (local.length > 64) return { error: 'Email address is too long' };
  if (!EMAIL_SHAPE.test(email) || CONTROL_CHARS.test(email)) return { error: 'Enter a valid email address' };
  return { value: email };
}

function normalizeIndianMobile(value) {
  if (typeof value !== 'string') return '';
  let digits = value.trim().replace(/[\s\-().]/g, '');
  if (digits.startsWith('+91')) digits = digits.slice(3);
  else if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2);
  digits = digits.replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(digits)) return '';
  return `+91${digits}`;
}

function validateIndianMobile(value) {
  const phone = normalizeIndianMobile(value);
  if (!phone) return { error: 'Enter a valid 10-digit Indian mobile number' };
  return { value: phone };
}

function validatePassword(value, confirm) {
  if (typeof value !== 'string' || !value) return { error: 'Password is required' };
  if (value.length < 6) return { error: 'Password must be at least 6 characters' };
  if (value.length > 12) return { error: 'Password must be at most 12 characters' };
  if (/\s/.test(value)) return { error: 'Password cannot contain spaces' };
  if (!/[A-Z]/.test(value)) return { error: 'Password must include an uppercase letter' };
  if (!/[a-z]/.test(value)) return { error: 'Password must include a lowercase letter' };
  if (!/[0-9]/.test(value)) return { error: 'Password must include a number' };
  if (!/[^A-Za-z0-9]/.test(value)) return { error: 'Password must include a special character' };
  if (typeof confirm !== 'string' || confirm !== value) return { error: 'Passwords do not match' };
  return { value };
}

module.exports = {
  normalizeName,
  validateFullName,
  normalizeEmail,
  validateEmail,
  normalizeIndianMobile,
  validateIndianMobile,
  validatePassword
};
