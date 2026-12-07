
import { NextResponse } from "next/server";
import { getExecutionHistory } from "@/app/lib/workflowStorage";

export async function GET() {
  try {
    const history = await getExecutionHistory();

    return NextResponse.json({
      success: true,
      count: history.length,
      history,
    });
  } catch (error) {
    console.error(
      "EXECUTION HISTORY ERROR:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error: "Could not retrieve execution history",
      },
      { status: 500 }
    );
  }
}
