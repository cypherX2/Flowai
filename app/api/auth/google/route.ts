
import { NextResponse } from "next/server";
import { google } from "googleapis";
import { randomBytes } from "crypto";

export async function GET() {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    const redirectUri =
      process.env.GOOGLE_REDIRECT_URI?.trim() ||
      "http://localhost:3000/api/auth/google/callback";

    if (!clientId || !clientSecret) {
      throw new Error(
        "Google OAuth credentials are missing from .env.local"
      );
    }

    const oauth2Client = new google.auth.OAuth2(
      clientId,
      clientSecret,
      redirectUri
    );

    const state = randomBytes(32).toString("hex");

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: [
        "https://www.googleapis.com/auth/gmail.readonly",
        "openid",
        "email",
      ],
      state,
    });

    const response = NextResponse.redirect(authUrl);

    response.cookies.set("google_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });

    console.log("GOOGLE OAUTH REDIRECT URI:", redirectUri);

    return response;
  } catch (error) {
    console.error("GOOGLE OAUTH START ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Could not start Google OAuth",
      },
      { status: 500 }
    );
  }
}
