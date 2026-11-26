/**
 * Zero-Knowledge Client-Side Vault Engine
 * Uses Web Crypto API (AES-GCM-256 + PBKDF2)
 * All encryption and decryption occurs strictly on the user's device.
 */

const PREFIX = "enc:v1:";
const ITERATIONS = 100000;
const SESSION_KEY = "resiliessance_vault_session";

function bufferToHex(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBuffer(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

async function deriveKey(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(pin),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt as any,
      iterations: ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Checks if a string is already encrypted with our vault prefix
 */
export function isEncrypted(value?: string | null): boolean {
  if (!value) return false;
  return value.startsWith(PREFIX);
}

/**
 * Encrypts a plaintext string using the Master PIN
 */
export async function encryptValue(plaintext: string, masterPin: string): Promise<string> {
  if (!plaintext || isEncrypted(plaintext)) return plaintext;

  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const key = await deriveKey(masterPin, salt);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as any },
    key,
    enc.encode(plaintext)
  );

  return `${PREFIX}${bufferToHex(salt)}:${bufferToHex(iv)}:${bufferToHex(encrypted)}`;
}

/**
 * Decrypts a vault ciphertext using the Master PIN.
 * If the value is not encrypted, returns it as-is for backward compatibility.
 */
export async function decryptValue(ciphertext: string, masterPin: string): Promise<string> {
  if (!ciphertext) return "";
  if (!isEncrypted(ciphertext)) return ciphertext; // Backward-compatible plain text

  try {
    const raw = ciphertext.substring(PREFIX.length);
    const parts = raw.split(":");
    if (parts.length !== 3) return ciphertext;

    const [saltHex, ivHex, encHex] = parts;
    const salt = hexToBuffer(saltHex);
    const iv = hexToBuffer(ivHex);
    const encryptedData = hexToBuffer(encHex);

    const key = await deriveKey(masterPin, salt);
    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as any },
      key,
      encryptedData as any
    );

    return new TextDecoder().decode(decrypted);
  } catch (err) {
    console.warn("Vault decryption failed (invalid PIN or corrupted cipher):", err);
    throw new Error("Invalid Master PIN or corrupted data");
  }
}

/**
 * Session PIN Storage (in-memory & scoped to active tab session)
 */
export function getSessionPin(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(SESSION_KEY);
}

export function setSessionPin(pin: string): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(SESSION_KEY, pin);
}

export function clearSessionPin(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(SESSION_KEY);
}

/**
 * Secure Clipboard Copy with automatic 30-second wipe
 */
let clipboardClearTimer: any = null;

export async function copyToClipboardSecure(
  text: string,
  label: string,
  timeoutMs = 30000
): Promise<boolean> {
  if (typeof window === "undefined" || !navigator.clipboard) return false;

  try {
    await navigator.clipboard.writeText(text);

    if (clipboardClearTimer) {
      clearTimeout(clipboardClearTimer);
    }

    clipboardClearTimer = setTimeout(async () => {
      try {
        const current = await navigator.clipboard.readText();
        if (current === text) {
          await navigator.clipboard.writeText("");
        }
      } catch {
        // Clipboard read permission might not be granted; silent pass
      }
    }, timeoutMs);

    return true;
  } catch (e) {
    console.error("Clipboard write error:", e);
    return false;
  }
}
