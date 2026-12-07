
import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { saveGoogleTokens } from "@/app/lib/googleTokenStorage";

export async function GET(request: NextRequest) {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    const redirectUri =
      process.env.GOOGLE_REDIRECT_URI?.trim() ||
      "http://localhost:3000/api/auth/google/callback";

    if (!clientId || !clientSecret) {
      throw new Error("Google OAuth credentials are missing");
    }

    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    const googleError = request.nextUrl.searchParams.get("error");

    if (googleError) {
      return NextResponse.json(
        { error: `Google authorization failed: ${googleError}` },
        { status: 400 }
      );
    }

    const savedState = request.cookies.get(
      "google_oauth_state"
    )?.value;

    if (!code || !state || !savedState || state !== savedState) {
      return NextResponse.json(
        { error: "Invalid OAuth request or state mismatch" },
        { status: 400 }
      );
    }

    const oauth2Client = new google.auth.OAuth2(
      clientId,
      clientSecret,
      redirectUri
    );

    const { tokens } = await oauth2Client.getToken(code);

    if (!tokens.refresh_token) {
      return NextResponse.json(
        {
          error:
            "No refresh token received. Reconnect Gmail and grant consent again.",
        },
        { status: 400 }
      );
    }

    oauth2Client.setCredentials(tokens);

    const gmail = google.gmail({
      version: "v1",
      auth: oauth2Client,
    });

    const profile = await gmail.users.getProfile({
      userId: "me",
    });

    const email = profile.data.emailAddress;

    if (!email) {
      throw new Error("Could not identify the connected Gmail account");
    }

    // Save the refresh token encrypted on the server.
    await saveGoogleTokens(email, tokens.refresh_token);

    console.log("GMAIL CONNECTED:", email);
    console.log("GMAIL TOKEN SAVED SECURELY");

    const response = NextResponse.redirect(
      new URL("/?gmail=connected", request.url)
    );

    response.cookies.delete("google_oauth_state");

    return response;
  } catch (error) {
    console.error("GOOGLE OAUTH CALLBACK ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Could not complete Gmail connection",
      },
      { status: 500 }
    );
  }
}
