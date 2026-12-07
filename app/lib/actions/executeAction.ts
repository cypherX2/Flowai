import { sendTelegramMessage } from "./telegram";
export type ActionInput = {
  action: string;
  service?: string;
  recipient?: string;
  message?: string;
};

export type ActionResult = {
  success: boolean;
  action: string;
  recipient?: string;
  message?: string;
  provider: string;
  status: "completed" | "failed";
  error?: string;
};

export async function executeAction(
  input: ActionInput
): Promise<ActionResult> {
 const {
  action,
  service = "telegram",
  recipient = "",
  message = "",
} = input;

  console.log("EXECUTING ACTION:", {
  action,
  service,
  recipient,
  message,
});
  switch (action) {
    case "send_message": {
  if (service !== "telegram") {
    return {
      success: false,
      action,
      recipient,
      message,
      provider: service,
      status: "failed",
      error: `Provider "${service}" is not implemented yet.`,
    };
  }

  try {
    const result = await sendTelegramMessage(
      message,
      recipient || undefined
    );

    console.log("TELEGRAM MESSAGE SENT:", result);

    return {
      success: true,
      action,
      recipient: result.chatId,
      message,
      provider: "telegram",
      status: "completed",
    };
  } catch (error) {
    console.error("TELEGRAM ERROR:", error);

    return {
      success: false,
      action,
      recipient,
      message,
      provider: "telegram",
      status: "failed",
      error:
        error instanceof Error
          ? error.message
          : "Telegram message failed",
    };
  }
}
    case "send_email": {
      console.log("EMAIL READY TO SEND:", {
        to: recipient,
        message,
      });

      return {
        success: true,
        action,
        recipient,
        message,
        provider: "mock-email",
        status: "completed",
      };
    }

    case "create_task": {
      console.log("TASK READY TO CREATE:", {
        recipient,
        message,
      });

      return {
        success: true,
        action,
        recipient,
        message,
        provider: "mock-task",
        status: "completed",
      };
    }

    default:
      return {
        success: false,
        action,
        recipient,
        message,
        provider: "none",
        status: "failed",
        error: `Unsupported action: ${action}`,
      };
  }
}