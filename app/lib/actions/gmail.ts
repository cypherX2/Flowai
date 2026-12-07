
import { google } from "googleapis";
import { getGoogleRefreshToken } from "@/app/lib/googleTokenStorage";

export async function getGmailClient(email: string) {
  const refreshToken = await getGoogleRefreshToken(email);

  if (!refreshToken) {
    throw new Error("Gmail account is not connected");
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  oauth2Client.setCredentials({
    refresh_token: refreshToken,
  });

  return google.gmail({
    version: "v1",
    auth: oauth2Client,
  });
}

function decodeBase64Url(data: string): string {
  return Buffer.from(data, "base64url").toString("utf8");
}

function getHeader(
  headers: { name?: string | null; value?: string | null }[],
  name: string
): string {
  return (
    headers.find(
      (header) =>
        header.name?.toLowerCase() === name.toLowerCase()
    )?.value ?? ""
  );
}

function collectBodies(payload: any): {
  plain: string[];
  html: string[];
} {
  const result = {
    plain: [] as string[],
    html: [] as string[],
  };

  function walk(part: any) {
    const mimeType = part.mimeType?.toLowerCase();

    if (part.body?.data) {
      const content = decodeBase64Url(part.body.data);

      if (mimeType === "text/plain") {
        result.plain.push(content);
      } else if (mimeType === "text/html") {
        result.html.push(content);
      }
    }

    for (const child of part.parts ?? []) {
      walk(child);
    }
  }

  walk(payload);

  return result;
}

function cleanHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<(br|\/p|\/div|\/tr|\/li|\/h[1-6])\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) =>
      String.fromCodePoint(Number(code))
    )
    .replace(/&#x([0-9a-f]+);/gi, (_, code) =>
      String.fromCodePoint(parseInt(code, 16))
    )
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractBody(payload: any): string {
  const bodies = collectBodies(payload);

  // Prefer plain text whenever available.
  if (bodies.plain.length) {
    return bodies.plain.join("\n\n").trim();
  }

  // Fall back to readable text extracted from HTML.
  if (bodies.html.length) {
    return cleanHtml(bodies.html.join("\n\n"));
  }

  return "";
}

export async function getLatestEmails(
  email: string,
  maxResults = 5
) {
  const gmail = await getGmailClient(email);

  const list = await gmail.users.messages.list({
    userId: "me",
    maxResults,
    q: "in:inbox",
  });

  const messageIds = list.data.messages ?? [];

  const emails = await Promise.all(
    messageIds.map(async (item) => {
      if (!item.id) return null;

      const response = await gmail.users.messages.get({
        userId: "me",
        id: item.id,
        format: "full",
      });

      const payload = response.data.payload;
      const headers = payload?.headers ?? [];

      return {
        id: response.data.id,
        threadId: response.data.threadId,
        subject: getHeader(headers, "Subject"),
        from: getHeader(headers, "From"),
        to: getHeader(headers, "To"),
        date: getHeader(headers, "Date"),
        body: payload ? extractBody(payload) : "",
      };
    })
  );

  return emails.filter(Boolean);
}

export async function getNewEmailsSinceHistory(
  email: string,
  startHistoryId: string
) {
  const gmail = await getGmailClient(email);

  const messageIds = new Set<string>();
  let pageToken: string | undefined;
  let latestHistoryId = startHistoryId;

  do {
    const response = await gmail.users.history.list({
      userId: "me",
      startHistoryId,
      historyTypes: ["messageAdded"],
      labelId: "INBOX",
      pageToken,
    });

    if (response.data.historyId) {
      latestHistoryId = response.data.historyId;
    }

    for (const historyItem of response.data.history ?? []) {
      for (const added of historyItem.messagesAdded ?? []) {
        if (added.message?.id) {
          messageIds.add(added.message.id);
        }
      }
    }

    pageToken = response.data.nextPageToken ?? undefined;
  } while (pageToken);

  const emails = await Promise.all(
    [...messageIds].map(async (id) => {
      const response = await gmail.users.messages.get({
        userId: "me",
        id,
        format: "full",
      });

      const payload = response.data.payload;
      const headers = payload?.headers ?? [];

      return {
        id: response.data.id,
        threadId: response.data.threadId,
        subject: getHeader(headers, "Subject"),
        from: getHeader(headers, "From"),
        to: getHeader(headers, "To"),
        date: getHeader(headers, "Date"),
        body: payload ? extractBody(payload) : "",
      };
    })
  );

  return {
    emails: emails.filter(
      (email): email is NonNullable<typeof email> => email !== null
    ),
    historyId: latestHistoryId,
  };
}

