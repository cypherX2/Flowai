
import { NextResponse } from "next/server";
import { getLatestEmails } from "@/app/lib/actions/gmail";

export async function GET() {
  try {
    const email = "bhatmusaibh02@gmail.com";

    const emails = await getLatestEmails(email, 5);

    return NextResponse.json({
      success: true,
      count: emails.length,
      emails,
    });
  } catch (error) {
    console.error("GMAIL FETCH ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Could not fetch Gmail messages",
      },
      { status: 500 }
    );
  }
}
