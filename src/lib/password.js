import bcrypt from 'bcryptjs';

export function hashPassword(plainText) {
  const raw = String(plainText || '');
  if (!raw) return '';
  if (raw.startsWith('$2a$') || raw.startsWith('$2b$') || raw.startsWith('$2y$')) {
    return raw;
  }
  return bcrypt.hashSync(raw, 10);
}

export function verifyPassword(plainText, stored) {
  const raw = String(plainText || '');
  const hash = String(stored || '');
  if (!raw || !hash) return false;
  if (hash.startsWith('$2a$') || hash.startsWith('$2b$') || hash.startsWith('$2y$')) {
    return bcrypt.compareSync(raw, hash);
  }
  return raw === hash;
}
