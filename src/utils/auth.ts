import { AuthUser, StoredUserAccount, UserRole } from '../types/pos';

const PBKDF2_ITERATIONS = 100000;
const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function generateSaltHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(bytes);
}

// Pure JS SHA-256 fallback only when Web Crypto SubtleCrypto is unavailable (e.g., non-HTTPS file://)
function sha256FallbackBytes(input: Uint8Array): Uint8Array {
  const k = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
    0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = input.length * 8;
  const paddedLen = Math.ceil((input.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(input);
  padded[input.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i += 1) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + s1 + ch + k[i] + w[i]) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i += 1) {
    outView.setUint32(i * 4, h[i], false);
  }
  return out;
}

async function hashPasswordWithSalt(
  password: string,
  salt: string,
  algorithmHint?: 'pbkdf2' | 'sha256'
): Promise<string> {
  const encoder = new TextEncoder();
  const canUseSubtle =
    typeof window !== 'undefined' && Boolean(window.crypto?.subtle);

  if (canUseSubtle && algorithmHint !== 'sha256') {
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const derivedBits = await window.crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: encoder.encode(salt),
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return `pbkdf2$${bytesToHex(new Uint8Array(derivedBits))}`;
  }

  let current: Uint8Array = encoder.encode(`${salt}:${password}`);
  for (let i = 0; i < 2000; i += 1) {
    current = sha256FallbackBytes(current);
  }
  return `sha256$${bytesToHex(current)}`;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function toSessionUser(account: StoredUserAccount): AuthUser {
  return {
    id: account.id,
    fullName: account.fullName,
    username: account.username,
    role: account.role,
  };
}

export async function registerUserAccount(
  existingUsers: StoredUserAccount[],
  input: {
    fullName: string;
    username: string;
    password: string;
    confirmPassword: string;
    role: UserRole;
  }
): Promise<
  | { ok: true; account: StoredUserAccount; sessionUser: AuthUser }
  | { ok: false; error: string }
> {
  const fullName = input.fullName.trim();
  const username = normalizeUsername(input.username);

  if (fullName.length < 2 || fullName.length > 60) {
    return {
      ok: false,
      error: 'Nama lengkap harus diisi (2–60 karakter).',
    };
  }

  if (!USERNAME_PATTERN.test(username)) {
    return {
      ok: false,
      error:
        'Username harus 3–30 karakter dan hanya boleh huruf, angka, titik, atau garis bawah.',
    };
  }

  if (input.password.length < 6 || input.password.length > 128) {
    return {
      ok: false,
      error: 'Kata sandi minimal 6 karakter.',
    };
  }

  if (input.password !== input.confirmPassword) {
    return {
      ok: false,
      error: 'Konfirmasi kata sandi tidak cocok.',
    };
  }

  const duplicate = existingUsers.some(
    (u) => normalizeUsername(u.username) === username
  );
  if (duplicate) {
    return {
      ok: false,
      error: 'Username sudah terdaftar. Gunakan username lain atau silakan masuk.',
    };
  }

  const salt = generateSaltHex(16);
  const passwordHash = await hashPasswordWithSalt(input.password, salt);

  const account: StoredUserAccount = {
    id: `user-${Date.now()}-${generateSaltHex(4)}`,
    fullName,
    username,
    role: input.role,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  return {
    ok: true,
    account,
    sessionUser: toSessionUser(account),
  };
}

export async function authenticateUserAccount(
  existingUsers: StoredUserAccount[],
  input: {
    username: string;
    password: string;
    role: UserRole;
  }
): Promise<
  | { ok: true; sessionUser: AuthUser }
  | { ok: false; error: string }
> {
  const username = normalizeUsername(input.username);

  if (!username || !input.password) {
    return {
      ok: false,
      error: 'Masukkan username dan kata sandi terlebih dahulu.',
    };
  }

  const matched = existingUsers.find(
    (u) => normalizeUsername(u.username) === username
  );

  if (!matched) {
    return {
      ok: false,
      error: 'Username atau kata sandi salah.',
    };
  }

  const hint = matched.passwordHash.startsWith('sha256$') ? 'sha256' : 'pbkdf2';
  const candidateHash = await hashPasswordWithSalt(
    input.password,
    matched.salt,
    hint
  );

  if (!timingSafeEqual(candidateHash, matched.passwordHash)) {
    return {
      ok: false,
      error: 'Username atau kata sandi salah.',
    };
  }

  if (matched.role !== input.role) {
    const actualRoleLabel = matched.role === 'owner' ? 'Owner' : 'Kasir';
    return {
      ok: false,
      error: `Akun ini terdaftar sebagai ${actualRoleLabel}. Pilih peran ${actualRoleLabel} untuk masuk.`,
    };
  }

  return {
    ok: true,
    sessionUser: toSessionUser(matched),
  };
}
