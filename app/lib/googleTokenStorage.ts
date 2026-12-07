
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "crypto";

import {
  mkdir,
  readFile,
  writeFile,
} from "fs/promises";

import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE_PATH = path.join(DATA_DIR, "google-tokens.json");
const HISTORY_FILE = path.join(DATA_DIR, "execution-history.json");

function getEncryptionKey(): Buffer {
  const key = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;

  if (!key || !/^[a-fA-F0-9]{64}$/.test(key)) {
    throw new Error(
      "GOOGLE_TOKEN_ENCRYPTION_KEY must be a 64-character hex key"
    );
  }

  return Buffer.from(key, "hex");
}

function encryptToken(token: string) {
  const key = getEncryptionKey();
  const iv = randomBytes(12);

  const cipher = createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final(),
  ]);

  return {
    iv: iv.toString("hex"),
    encrypted: encrypted.toString("hex"),
    authTag: cipher.getAuthTag().toString("hex"),
  };
}

function decryptToken(data: {
  iv: string;
  encrypted: string;
  authTag: string;
}): string {
  const key = getEncryptionKey();

  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(data.iv, "hex")
  );

  decipher.setAuthTag(Buffer.from(data.authTag, "hex"));

  return Buffer.concat([
    decipher.update(Buffer.from(data.encrypted, "hex")),
    decipher.final(),
  ]).toString("utf8");
}

type GmailWatchState = {
  historyId: string;
  expiration: string;
  topicName: string;
};

type StoredGoogleAccount = {
  email: string;
  refreshToken: {
    iv: string;
    encrypted: string;
    authTag: string;
  };
  connectedAt: string;
  gmailWatch?: GmailWatchState;
};

async function readAccounts(): Promise<StoredGoogleAccount[]> {
  try {
    const content = await readFile(FILE_PATH, "utf8");
    const accounts = JSON.parse(content);

    return Array.isArray(accounts) ? accounts : [];
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code !== "ENOENT"
    ) {
      throw error;
    }

    return [];
  }
}

async function writeAccounts(accounts: StoredGoogleAccount[]) {
  await mkdir(DATA_DIR, { recursive: true });

  const temporaryFile = `${FILE_PATH}.tmp`;

  await writeFile(
    temporaryFile,
    JSON.stringify(accounts, null, 2),
    { mode: 0o600 }
  );

  const { rename } = await import("fs/promises");
  await rename(temporaryFile, FILE_PATH);
}

// ========================================
// SAVE GOOGLE TOKENS
// ========================================

export async function saveGoogleTokens(
  email: string,
  refreshToken: string
) {
  if (!email || !refreshToken) {
    throw new Error("Email and refresh token are required");
  }

  const accounts = await readAccounts();
  const existing = accounts.find((item) => item.email === email);

  const account: StoredGoogleAccount = {
    email,
    refreshToken: encryptToken(refreshToken),
    connectedAt: new Date().toISOString(),
    gmailWatch: existing?.gmailWatch,
  };

  const updatedAccounts = accounts.filter(
    (item) => item.email !== email
  );

  updatedAccounts.push(account);

  await writeAccounts(updatedAccounts);

  return {
    email,
    connected: true,
  };
}

// ========================================
// GET GOOGLE REFRESH TOKEN
// ========================================

export async function getGoogleRefreshToken(
  email: string
): Promise<string | null> {
  const accounts = await readAccounts();

  const account = accounts.find(
    (item) => item.email === email
  );

  if (!account) return null;

  return decryptToken(account.refreshToken);
}

// ========================================
// SAVE GMAIL WATCH STATE
// ========================================

export async function saveGmailWatchState(
  email: string,
  state: GmailWatchState
) {
  const accounts = await readAccounts();

  const account = accounts.find(
    (item) => item.email === email
  );

  if (!account) {
    throw new Error(`Google account not found: ${email}`);
  }

  account.gmailWatch = state;

  await writeAccounts(accounts);

  return {
    email,
    watchSaved: true,
    expiration: state.expiration,
  };
}

// ========================================
// GET GMAIL WATCH STATE
// ========================================

export async function getGmailWatchState(
  email: string
): Promise<GmailWatchState | null> {
  const accounts = await readAccounts();

  const account = accounts.find(
    (item) => item.email === email
  );

  return account?.gmailWatch ?? null;
}

// ========================================
// EXECUTION HISTORY
// ========================================

export async function getExecutionHistory() {
  try {
    const data = await readFile(HISTORY_FILE, "utf-8");
    const history = JSON.parse(data);

    return Array.isArray(history) ? history : [];
  } catch {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(HISTORY_FILE, "[]");

    return [];
  }
}
