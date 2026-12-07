
import { NextResponse } from "next/server";
import {
  getWorkflows,
  saveWorkflow,
  deleteWorkflow,
} from "@/app/lib/workflowStorage";

// GET — Retrieve saved workflows
export async function GET() {
  try {
    const workflows = await getWorkflows();

    return NextResponse.json({
      success: true,
      workflows,
    });
  } catch (error) {
    console.error("GET WORKFLOWS ERROR:", error);

    return NextResponse.json(
      { error: "Could not retrieve workflows" },
      { status: 500 }
    );
  }
}

// POST — Save a workflow
export async function POST(request: Request) {
  try {
    const workflow = await request.json();

    if (
      !workflow.id ||
      !Array.isArray(workflow.nodes) ||
      !Array.isArray(workflow.edges)
    ) {
      return NextResponse.json(
        { error: "Invalid workflow data" },
        { status: 400 }
      );
    }

    const savedWorkflow = await saveWorkflow({
      ...workflow,
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      workflow: savedWorkflow,
    });
  } catch (error) {
    console.error("SAVE WORKFLOW ERROR:", error);

    return NextResponse.json(
      { error: "Could not save workflow" },
      { status: 500 }
    );
  }
}

// DELETE — Permanently delete a workflow
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const workflowId = searchParams.get("id");

    if (!workflowId) {
      return NextResponse.json(
        { error: "Workflow ID is required" },
        { status: 400 }
      );
    }

    const deleted = await deleteWorkflow(workflowId);

    if (!deleted) {
      return NextResponse.json(
        { error: "Workflow not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Workflow deleted successfully",
      workflowId,
    });
  } catch (error) {
    console.error("DELETE WORKFLOW ERROR:", error);

    return NextResponse.json(
      { error: "Could not delete workflow" },
      { status: 500 }
    );
  }
}
