import crypto from "node:crypto";

function loadKeyFromEnv(envVar = "ENCRYPTION_KEY"): Buffer {
  const raw = process.env[envVar];
  if (!raw) {
    throw new Error(
      `Secret key not set in env (${envVar}). Provide a 32-byte key (hex or base64).`
    );
  }

  // Try hex, then base64
  let key: Buffer;
  if (/^[0-9a-fA-F]+$/.test(raw) && raw.length === 64) {
    // hex 64 chars -> 32 bytes
    key = Buffer.from(raw, "hex");
  } else {
    // try base64
    try {
      key = Buffer.from(raw, "base64");
    } catch {
      throw new Error("SECRET_KEY invalid: not valid hex or base64");
    }
  }

  if (key.length !== 32) {
    throw new Error(
      `SECRET_KEY must be 32 bytes (256 bits). Current length: ${key.length} bytes.`
    );
  }
  return key;
}

/* ---------- Encryption / Decryption ---------- */

/**
 * Encrypt text using AES-256-GCM.
 * Returned format: v1:<base64(iv||authTag||ciphertext)>
 */
export function encrypt(plainText: string): string {
  try {
    const key = loadKeyFromEnv(); // throws if invalid/missing
    const iv = crypto.randomBytes(12); // 96-bit recommended for GCM

    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const ciphertext = Buffer.concat([
      cipher.update(Buffer.from(plainText, "utf8")),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag(); // 16 bytes

    // payload: iv (12) | authTag (16) | ciphertext (variable)
    const payload = Buffer.concat([iv, authTag, ciphertext]);
    return `v1:${payload.toString("base64")}`;
  } catch (err) {
    // Avoid logging plaintext or keys. Log minimal information only.
    console.error("Encryption failed:", (err as Error).message);
    throw new Error("Encryption failed");
  }
}

/**
 * Decrypts a string produced by encrypt().
 */
export function decrypt(token: string): string {
  try {
    if (!token.startsWith("v1:")) {
      throw new Error("Unsupported token version or format");
    }
    const key = loadKeyFromEnv();

    const payload = Buffer.from(token.slice(3), "base64");
    if (payload.length < 12 + 16) {
      throw new Error("Invalid payload length");
    }

    const iv = payload.subarray(0, 12);
    const authTag = payload.subarray(12, 12 + 16);
    const ciphertext = payload.subarray(12 + 16);

    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);

    return decrypted.toString("utf8");
  } catch (err) {
    console.error("Decryption failed:", (err as Error).message);
    throw new Error("Decryption failed");
  }
}

/* ---------- Hash & secureCompare ---------- */

/**
 * SHA-256 hex digest of input.
 */
export function hashHex(text: string): string {
  return crypto.createHash("sha256").update(text, "utf8").digest("hex");
}

/**
 * Constant-time comparison using SHA-256 digests (works for variable input lengths).
 * Returns true only if equal.
 */
export function secureCompare(a: string, b: string): boolean {
  const aDigest = crypto.createHash("sha256").update(a, "utf8").digest();
  const bDigest = crypto.createHash("sha256").update(b, "utf8").digest();

  // crypto.timingSafeEqual requires equal lengths — both digests are 32 bytes
  return crypto.timingSafeEqual(aDigest, bDigest);
}
