export async function sendTelegramMessage(
  message: string,
  chatId?: string
) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const recipient =
    chatId || process.env.TELEGRAM_CHAT_ID;

  if (!token || !recipient) {
    throw new Error("Telegram credentials are missing");
  }

  if (!message.trim()) {
    throw new Error("Telegram message cannot be empty");
  }

  const response = await fetch(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: recipient,
        text: message,
      }),
    }
  );

  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error(
      result.description || "Telegram message failed"
    );
  }

  return {
    success: true,
    provider: "telegram",
    messageId: result.result.message_id,
    chatId: recipient,
  };
}