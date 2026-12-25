import crypto from 'crypto';

const GLOBAL_SALT = process.env.FLAG_GLOBAL_SALT || 'cybernove_default_salt_2026';

/**
 * Hashes a plaintext flag string securely with HMAC-SHA256 and salt.
 * Ensures plaintext flags are never stored in the database.
 */
export function hashFlag(flag: string, customSalt?: string): string {
  const normalized = flag.trim();
  const salt = customSalt || GLOBAL_SALT;
  return crypto.createHmac('sha256', salt).update(normalized).digest('hex');
}

/**
 * Compares a submitted flag against an expected flag hash in constant time
 * to prevent timing side-channel attacks.
 */
export function verifyFlag(submittedFlag: string, expectedHash: string, customSalt?: string): boolean {
  try {
    const submittedHash = hashFlag(submittedFlag, customSalt);
    const hashBufferA = Buffer.from(submittedHash, 'hex');
    const hashBufferB = Buffer.from(expectedHash, 'hex');

    if (hashBufferA.length !== hashBufferB.length) {
      return false;
    }

    return crypto.timingSafeEqual(hashBufferA, hashBufferB);
  } catch {
    return false;
  }
}

/**
 * Validates the canonical CyberNove flag format: CNCTF{...}
 */
export function isValidFlagFormat(flag: string): boolean {
  if (!flag || typeof flag !== 'string') return false;
  const pattern = /^CNCTF\{[A-Za-z0-9_!@#$%^&*()\-+=]{3,120}\}$/;
  return pattern.test(flag.trim());
}

/**
 * Mask submitted flags for safe logging (e.g. "CNCTF{***992}")
 */
export function maskFlag(flag: string): string {
  if (!flag) return '***';
  if (flag.length <= 8) return '********';
  return flag.substring(0, 6) + '***' + flag.substring(flag.length - 4);
}
