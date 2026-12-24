import crypto from 'node:crypto';

export function normalizeClaimText(raw) {
  if (typeof raw !== 'string') {
    return '';
  }
  return raw.trim().replace(/\s+/g, ' ');
}

export function hashClaimText(normalizedText) {
  return crypto
    .createHash('sha256')
    .update(normalizedText.toLowerCase())
    .digest('hex');
}
