/**
 * Encryption utilities for at-rest message encryption.
 *
 * Uses Web Crypto API (SubtleCrypto):
 *  - AES-256-GCM for message encryption
 *  - PBKDF2-SHA256 for key derivation from couple_id + app pepper + salt
 *  - AES-GCM key wrapping to store the shared key in the database
 *
 * Architecture:
 *   When a couple is created, a random AES-256-GCM "shared key" is generated.
 *   It is wrapped using a key derived via PBKDF2 from (couple_id + pepper +
 *   random salt).  The wrapped key and the salt are stored on the `couples`
 *   table.  Both members can derive the same wrapping key (same couple_id,
 *   same salt) and therefore unwrap the shared key to encrypt/decrypt messages.
 *
 *   This is **encryption at rest** — it protects against raw database dumps
 *   and backup leaks, but not against a dedicated attacker with full DB +
 *   client-code access.
 */

const APP_PEPPER = "lyfelon-msg-enc-v2";
const PBKDF2_ITERATIONS = 150000;
const KEY_CACHE = new Map<string, CryptoKey>();
const encoder = new TextEncoder();
const decoder = new TextDecoder();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toBase64url(buf: ArrayBuffer | SharedArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64url(s: string): Uint8Array {
  const raw = s.replace(/-/g, "+").replace(/_/g, "/");
  const pad = raw.length % 4 === 0 ? raw : raw + "=".repeat(4 - (raw.length % 4));
  return Uint8Array.from(atob(pad), (c) => c.charCodeAt(0));
}

/** Convert a Uint8Array to a plain ArrayBuffer (copy). */
function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Generate a cryptographically random salt (16 bytes, base64url). */
export function generateSalt(): string {
  return toBase64url(crypto.getRandomValues(new Uint8Array(16)).buffer);
}

/** Generate a random 12-byte IV for AES-GCM. */
export function generateIV(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(12));
}

/**
 * Generate a new AES-256-GCM key for message encryption.
 * Must be extractable so it can be wrapped for database storage.
 */
export async function generateSharedKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true, // extractable – needed for wrapKey
    ["encrypt", "decrypt"],
  );
}

/**
 * Derive an AES-256-GCM wrapping key from a passphrase and salt.
 */
async function deriveWrappingKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(encoder.encode(passphrase)),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false, // not extractable – only used for wrap/unwrap in-memory
    ["wrapKey", "unwrapKey"],
  );
}

/**
 * Build the passphrase used for key derivation.
 * Both couple members derive the *same* wrapping key because they share the
 * same couple_id and the salt is stored on the couple row.
 */
function buildPassphrase(coupleId: string): string {
  return `${coupleId}:${APP_PEPPER}`;
}

/**
 * Wrap (encrypt) a shared key for database storage.
 * Returns base64url(12-byte IV || wrappedKey).
 */
export async function wrapSharedKey(
  key: CryptoKey,
  coupleId: string,
  salt: string,
): Promise<string> {
  const passphrase = buildPassphrase(coupleId);
  const wrappingKey = await deriveWrappingKey(passphrase, fromBase64url(salt));
  const iv = generateIV();

  const wrapped = await crypto.subtle.wrapKey(
    "raw",
    key,
    wrappingKey,
    { name: "AES-GCM", iv: toArrayBuffer(iv) } as any,
  );

  const combined = new Uint8Array(12 + wrapped.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(wrapped), 12);

  return toBase64url(combined.buffer);
}

/**
 * Unwrap (decrypt) a stored wrapped key.
 * Returns a CryptoKey usable for AES-GCM encrypt/decrypt.
 */
export async function unwrapSharedKey(
  wrappedBase64: string,
  coupleId: string,
  salt: string,
): Promise<CryptoKey> {
  const passphrase = buildPassphrase(coupleId);
  const wrappingKey = await deriveWrappingKey(passphrase, fromBase64url(salt));

  const combined = fromBase64url(wrappedBase64);
  const iv = combined.slice(0, 12);
  const wrapped = combined.slice(12);

  return crypto.subtle.unwrapKey(
    "raw",
    toArrayBuffer(wrapped),
    wrappingKey,
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    { name: "AES-GCM", length: 256 },
    false, // not extractable – only used in-memory
    ["encrypt", "decrypt"],
  );
}

/**
 * Encrypt a plaintext message using the shared AES-GCM key.
 * Returns base64url(12-byte IV || ciphertext).
 */
export async function encryptMessage(key: CryptoKey, plaintext: string): Promise<string> {
  const iv = generateIV();
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    key,
    toArrayBuffer(encoder.encode(plaintext)),
  );

  const combined = new Uint8Array(12 + ciphertext.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(ciphertext), 12);

  return toBase64url(combined.buffer);
}

/**
 * Decrypt a base64url(IV || ciphertext) string using the shared AES-GCM key.
 */
export async function decryptMessage(key: CryptoKey, encryptedBase64: string): Promise<string> {
  const combined = fromBase64url(encryptedBase64);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(combined.slice(0, 12)) },
    key,
    toArrayBuffer(combined.slice(12)),
  );
  return decoder.decode(plaintext);
}

/**
 * Get the shared CryptoKey for a couple from cache or by unwrapping.
 * The caller must first fetch `encryption_salt` and `encrypted_key` from the
 * `couples` table.
 */
export async function getSharedKey(
  coupleId: string,
  encryptionSalt: string,
  encryptedKey: string,
): Promise<CryptoKey> {
  const cached = KEY_CACHE.get(coupleId);
  if (cached) return cached;

  const key = await unwrapSharedKey(encryptedKey, coupleId, encryptionSalt);
  KEY_CACHE.set(coupleId, key);
  return key;
}

/** Generate the full encryption payload for a new couple. */
export async function createCoupleEncryption(coupleId: string): Promise<{
  encryption_salt: string;
  encrypted_key: string;
}> {
  const salt = generateSalt();
  const sharedKey = await generateSharedKey();
  const encryptedKey = await wrapSharedKey(sharedKey, coupleId, salt);
  return { encryption_salt: salt, encrypted_key: encryptedKey };
}

/** Clear the in-memory key cache (call on logout). */
export function clearKeyCache(): void {
  KEY_CACHE.clear();
}
