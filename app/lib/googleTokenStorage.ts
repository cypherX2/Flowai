
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "crypto";

import { createAdminClient } from "@/app/lib/supabase/admin";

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

  decipher.setAuthTag(
    Buffer.from(data.authTag, "hex")
  );

  return Buffer.concat([
    decipher.update(
      Buffer.from(data.encrypted, "hex")
    ),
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

// ========================================
// READ GOOGLE ACCOUNTS
// ========================================

async function readAccount(
  email: string
): Promise<StoredGoogleAccount | null> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("flowai_google_accounts")
    .select("data")
    .eq("email", email)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Failed to read Google account: ${error.message}`
    );
  }

  return data?.data as StoredGoogleAccount | null;
}

// ========================================
// WRITE GOOGLE ACCOUNT
// ========================================

async function writeAccount(
  account: StoredGoogleAccount
) {
  const supabase = createAdminClient();

  const { error } = await supabase
    .from("flowai_google_accounts")
    .upsert(
      {
        email: account.email,
        data: account,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "email" }
    );

  if (error) {
    throw new Error(
      `Failed to save Google account: ${error.message}`
    );
  }
}

// ========================================
// SAVE GOOGLE TOKENS
// ========================================

export async function saveGoogleTokens(
  email: string,
  refreshToken: string
) {
  if (!email || !refreshToken) {
    throw new Error(
      "Email and refresh token are required"
    );
  }

  const existing = await readAccount(email);

  const account: StoredGoogleAccount = {
    email,
    refreshToken: encryptToken(refreshToken),
    connectedAt: new Date().toISOString(),
    gmailWatch: existing?.gmailWatch,
  };

  await writeAccount(account);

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
  const account = await readAccount(email);

  if (!account) {
    return null;
  }

  return decryptToken(account.refreshToken);
}

// ========================================
// SAVE GMAIL WATCH STATE
// ========================================

export async function saveGmailWatchState(
  email: string,
  state: GmailWatchState
) {
  const account = await readAccount(email);

  if (!account) {
    throw new Error(
      `Google account not found: ${email}`
    );
  }

  account.gmailWatch = state;

  await writeAccount(account);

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
  const account = await readAccount(email);

  return account?.gmailWatch ?? null;
}

// ========================================
// EXECUTION HISTORY
// Kept for compatibility with existing imports.
// ========================================

export async function getExecutionHistory() {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("flowai_execution_history")
    .select("data")
    .order("created_at", { ascending: false })
    .limit(1000);

  if (error) {
    throw new Error(
      `Failed to load execution history: ${error.message}`
    );
  }

  return (data ?? []).map((row) => row.data);
}
