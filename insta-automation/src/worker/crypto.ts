/**
 * Token encryption at rest.
 * Key is derived from SESSION_SECRET (SHA-256), so rotating SESSION_SECRET
 * invalidates stored tokens — users must reconnect (documented in README).
 * Format: `v1.<b64 iv>.<b64 ciphertext>` (AES-256-GCM, 12-byte IV).
 */
const te = new TextEncoder();

function b64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function unb64(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function encKey(secret: string): Promise<CryptoKey> {
  const hash = await crypto.subtle.digest("SHA-256", te.encode(`ig-token-key:${secret}`));
  return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

export async function encryptToken(secret: string, plaintext: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      await encKey(secret),
      te.encode(plaintext),
    ),
  );
  return `v1.${b64(iv)}.${b64(ct)}`;
}

/** Returns null on wrong key or corrupted data (never throws). */
export async function decryptToken(secret: string, stored: string): Promise<string | null> {
  const [version, ivPart, ctPart] = stored.split(".");
  if (version !== "v1" || !ivPart || !ctPart) return null;
  try {
    const pt = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: unb64(ivPart) },
      await encKey(secret),
      unb64(ctPart),
    );
    return new TextDecoder().decode(pt);
  } catch {
    return null;
  }
}
