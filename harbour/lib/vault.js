const SALT_KEY = "harbor.salt";
const CHECK_KEY = "harbor.check";
const DATA_KEY = "harbor.data";
const CHECK_PLAIN = "harbor-vault-v1";

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function randomBytes(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

function toBase64(bytes) {
  let binary = "";
  bytes.forEach((value) => {
    binary += String.fromCharCode(value);
  });
  return btoa(binary);
}

function fromBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function deriveKey(password, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptText(key, value) {
  const iv = randomBytes(12);
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    textEncoder.encode(value)
  );

  return {
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(cipher)),
  };
}

async function decryptText(key, payload) {
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(payload.iv) },
    key,
    fromBase64(payload.data)
  );
  return textDecoder.decode(plain);
}

export function hasVault() {
  return Boolean(localStorage.getItem(SALT_KEY));
}

export function eraseVault() {
  localStorage.removeItem(SALT_KEY);
  localStorage.removeItem(CHECK_KEY);
  localStorage.removeItem(DATA_KEY);
}

export async function createVault(password) {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt);
  const check = await encryptText(key, CHECK_PLAIN);
  const data = await encryptText(key, "[]");

  localStorage.setItem(SALT_KEY, toBase64(salt));
  localStorage.setItem(CHECK_KEY, JSON.stringify(check));
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
  return key;
}

export async function unlockVault(password) {
  const saltValue = localStorage.getItem(SALT_KEY);
  const checkValue = localStorage.getItem(CHECK_KEY);
  const dataValue = localStorage.getItem(DATA_KEY);

  if (!saltValue || !checkValue || !dataValue) {
    throw new Error("This browser does not have a Harbour vault yet.");
  }

  const key = await deriveKey(password, fromBase64(saltValue));

  try {
    const plain = await decryptText(key, JSON.parse(checkValue));
    if (plain !== CHECK_PLAIN) {
      throw new Error("mismatch");
    }
    const entries = JSON.parse(await decryptText(key, JSON.parse(dataValue)));
    return { key, entries: Array.isArray(entries) ? entries : [] };
  } catch {
    throw new Error("That master password does not match.");
  }
}

export async function writeEntries(key, entries) {
  const data = await encryptText(key, JSON.stringify(entries));
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  } catch {
    throw new Error(
      "This browser is out of room for saved logins. Remove a photo or an older login, then try again."
    );
  }
}
