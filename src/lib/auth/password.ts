import "server-only";

import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

// scrypt is a memory-hard key derivation function built into Node.js,
// recommended by OWASP for password storage. N = 2^17, r = 8, p = 1 is the
// OWASP Password Storage Cheat Sheet minimum (about 128 MiB of memory per
// hash). Parameters are stored with each hash, so older hashes still verify
// and are upgraded at the next successful login (see needsRehash).
const KEY_LENGTH = 64;
const PARAMS = { N: 2 ** 17, r: 8, p: 1 };
// Node refuses to use more memory than this; 128 * N * r is just over 128 MiB.
const MAX_MEMORY = 256 * 1024 * 1024;

function deriveKey(password: string, salt: Buffer, options: ScryptOptions) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, { ...options, maxmem: MAX_MEMORY }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

// Format: scrypt$N$r$p$salt$hash (salt and hash in base64)
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt, PARAMS);
  const { N, r, p } = PARAMS;
  return `scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [algorithm, N, r, p, salt, hash] = stored.split("$");
  if (algorithm !== "scrypt" || !salt || !hash) return false;

  const expected = Buffer.from(hash, "base64");
  const actual = await deriveKey(password, Buffer.from(salt, "base64"), {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });
  // Constant-time comparison so response timing doesn't leak how many bytes matched.
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// True when a hash was made with weaker settings than the current ones.
export function needsRehash(stored: string) {
  const [algorithm, N, r, p] = stored.split("$");
  return algorithm !== "scrypt" || Number(N) < PARAMS.N || Number(r) < PARAMS.r || Number(p) < PARAMS.p;
}
