
import { NextRequest, NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";

import {
  getGmailWatchState,
  saveGmailWatchState,
} from "@/app/lib/googleTokenStorage";

import {
  getNewEmailsSinceHistory,
} from "@/app/lib/actions/gmail";

const googleAuthClient = new OAuth2Client();

async function verifyPubSubRequest(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    throw new Error("Missing Pub/Sub authorization token");
  }

  const audience = process.env.PUBSUB_AUDIENCE;
  const expectedEmail =
    process.env.PUBSUB_SERVICE_ACCOUNT_EMAIL;

  if (!audience || !expectedEmail) {
    throw new Error("Pub/Sub authentication environment variables are missing");
  }

  const idToken = authorization.slice("Bearer ".length);

  const ticket = await googleAuthClient.verifyIdToken({
    idToken,
    audience,
  });

  const payload = ticket.getPayload();

  if (
    !payload ||
    payload.email !== expectedEmail ||
    payload.email_verified !== true
  ) {
    throw new Error("Invalid Pub/Sub service account identity");
  }
}

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate Pub/Sub delivery.

    await verifyPubSubRequest(request);

    // 2. Read Pub/Sub notification.

    const body = await request.json();
    const encodedData = body?.message?.data;

    if (!encodedData) {
      return NextResponse.json(
        { success: false, error: "Missing Pub/Sub message data" },
        { status: 400 }
      );
    }

    const decodedData = Buffer.from(
      encodedData,
      "base64"
    ).toString("utf8");

    const notification = JSON.parse(decodedData);

    const emailAddress = notification.emailAddress;
    const notificationHistoryId =
      notification.historyId;

    if (!emailAddress || !notificationHistoryId) {
      return NextResponse.json(
        { success: false, error: "Invalid Gmail notification" },
        { status: 400 }
      );
    }

    // 3. Find the saved Gmail watch checkpoint.

    const watchState =
      await getGmailWatchState(emailAddress);

    if (!watchState) {
      console.warn(
        "No Gmail watch state found for:",
        emailAddress
      );

      // Acknowledge notifications for accounts we are not watching.
      return NextResponse.json({
        success: true,
        message: "No active Gmail watch state",
      });
    }

    // 4. Retrieve messages added since the last checkpoint.

    const result = await getNewEmailsSinceHistory(
      emailAddress,
      watchState.historyId
    );

    const emails = result.emails ?? [];

    console.log(
      `Gmail notification received for ${emailAddress}. New messages: ${emails.length}`
    );

    // 5. Send each exact email to the workflow executor.

    const baseUrl = new URL(request.url).origin;

    for (const email of emails) {
      if (!email.id) {
        throw new Error("A retrieved Gmail message has no ID");
      }

      const executionResponse = await fetch(
        `${baseUrl}/api/workflows/execute`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
          }),
          cache: "no-store",
        }
      );

      if (!executionResponse.ok) {
        const errorText = await executionResponse.text();

        throw new Error(
          `Workflow execution request failed for email ${email.id}: ${errorText}`
        );
      }

      const executionResult =
        await executionResponse.json();

      if (!executionResult.success) {
        throw new Error(
          `Workflow execution failed for email ${email.id}`
        );
      }

      if (
        executionResult.summary &&
        executionResult.summary.failed > 0
      ) {
        throw new Error(
          `One or more workflows failed for email ${email.id}`
        );
      }

      console.log(
        "Processed Gmail message:",
        email.id,
        executionResult.summary
      );
    }

    // 6. Advance checkpoint only after successful processing.

    const newHistoryId =
      result.historyId || notificationHistoryId;

    await saveGmailWatchState(emailAddress, {
      ...watchState,
      historyId: newHistoryId,
    });

    // 7. Acknowledge Pub/Sub.

    return NextResponse.json({
      success: true,
      message: "Gmail notification processed",
      emailAddress,
      processedEmails: emails.length,
      historyId: newHistoryId,
    });
  } catch (error) {
    console.error("GMAIL WEBHOOK ERROR:", error);

    // Non-2xx response tells Pub/Sub delivery failed,
    // allowing it to retry according to subscription settings.

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Gmail webhook processing failed",
      },
      { status: 500 }
    );
  }
}
