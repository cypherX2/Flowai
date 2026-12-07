
import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import {
  getGoogleRefreshToken,
  saveGmailWatchState,
} from "@/app/lib/googleTokenStorage";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: "Gmail account email is required" },
        { status: 400 }
      );
    }

    const refreshToken = await getGoogleRefreshToken(email);

    if (!refreshToken) {
      return NextResponse.json(
        { error: "Gmail account is not connected" },
        { status: 404 }
      );
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    const topicName =
      "projects/flowai-516621/topics/flowai-gmail-notifications";

    if (!clientId || !clientSecret) {
      throw new Error("Google OAuth credentials are missing");
    }

    const oauth2Client = new google.auth.OAuth2(
      clientId,
      clientSecret
    );

    oauth2Client.setCredentials({
      refresh_token: refreshToken,
    });

    const gmail = google.gmail({
      version: "v1",
      auth: oauth2Client,
    });

    const watchResponse = await gmail.users.watch({
      userId: "me",
      requestBody: {
        topicName,
        labelIds: ["INBOX"],
      },
    });

    const historyId = watchResponse.data.historyId;
    const expiration = watchResponse.data.expiration;

    if (!historyId || !expiration) {
      throw new Error("Gmail did not return watch information");
    }

    await saveGmailWatchState(email, {
      historyId,
      expiration,
      topicName,
    });

    return NextResponse.json({
      success: true,
      email,
      historyId,
      expiration: new Date(Number(expiration)).toISOString(),
      topicName,
    });
  } catch (error) {
    console.error("GMAIL WATCH ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Could not start Gmail watch",
      },
      { status: 500 }
    );
  }
}
