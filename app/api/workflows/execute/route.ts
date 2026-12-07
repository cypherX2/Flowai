
import { NextResponse } from "next/server";
import OpenAI from "openai";

import { executeAction } from "@/app/lib/actions/executeAction";
import { getLatestEmails } from "@/app/lib/actions/gmail";

import {
  getWorkflows,
  claimWorkflowExecution,
  completeWorkflowExecution,
  releaseWorkflowExecution,
  saveExecutionHistory,
} from "@/app/lib/workflowStorage";

const openai = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
});

type WorkflowNode = {
  id: string;
  type: string;
  data?: {
    title?: string;
    prompt?: string;
    event?: string;
    action?: string;
    service?: string;
    output?: unknown;
    recipient?: string;
    message?: string;
    keywords?: string[];
  };
};

type WorkflowEdge = {
  source: string;
  target: string;
};

type Workflow = {
  id: string;
  name?: string;
  isActive?: boolean;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
};

type TriggerEmail = {
  id?: string | null;
  subject?: string | null;
  from?: string | null;
  to?: string | null;
  date?: string | null;
  body?: string | null;
  [key: string]: unknown;
};

// ========================================
// HISTORY LOGGER
// ========================================

async function logHistory(
  record: Parameters<typeof saveExecutionHistory>[0]
) {
  try {
    await saveExecutionHistory(record);
  } catch (error) {
    console.error("HISTORY SAVE ERROR:", error);
  }
}

// ========================================
// EXECUTE ONE WORKFLOW
// ========================================

async function executeSingleWorkflow(
  workflow: Workflow,
  triggerData: Record<string, unknown>
) {
  const nodes = workflow.nodes ?? [];
  const edges = workflow.edges ?? [];

  if (!nodes.length) {
    throw new Error("Workflow has no nodes");
  }

  const nodeMap = new Map<string, WorkflowNode>();

  for (const node of nodes) {
    nodeMap.set(node.id, node);
  }

  const adjacency = new Map<string, string[]>();
  const incoming = new Set<string>();

  for (const node of nodes) {
    adjacency.set(node.id, []);
  }

  for (const edge of edges) {
    if (
      !nodeMap.has(edge.source) ||
      !nodeMap.has(edge.target)
    ) {
      continue;
    }

    adjacency.get(edge.source)!.push(edge.target);
    incoming.add(edge.target);
  }

  const startNodes = nodes.filter(
    (node) => !incoming.has(node.id)
  );

  if (!startNodes.length) {
    throw new Error("No starting node found");
  }

  const queue: string[] = startNodes.map(
    (node) => node.id
  );

  const visited = new Set<string>();
  const executionOrder: string[] = [];
  const results: Record<string, any> = {};

  while (queue.length > 0) {
    const currentId = queue.shift()!;

    if (visited.has(currentId)) {
      continue;
    }

    visited.add(currentId);

    const node = nodeMap.get(currentId);

    if (!node) {
      continue;
    }

    executionOrder.push(node.id);

    console.log(
      `[${workflow.name ?? workflow.id}] Executing:`,
      node.id,
      node.type
    );

    // TRIGGER

    if (
      node.type === "trigger" ||
      node.id === "trigger-1"
    ) {
      results[node.id] = {
        type: "trigger",
        event: node.data?.event ?? "webhook",
        output: triggerData,
        status: "completed",
      };

      console.log("TRIGGER OUTPUT:", triggerData);
    }

    // AI AGENT

    else if (
      node.type === "ai" ||
      node.id === "ai-1"
    ) {
      const prompt =
        node.data?.prompt?.trim() ||
        "Create a short, natural message based on the incoming data. Return only the message that should be sent by the next action. Do not use Markdown, headings, bullet points, analysis, explanations, or instructions.";

      const aiPreviousNodeId =
        executionOrder.length >= 2
          ? executionOrder[executionOrder.length - 2]
          : null;

      const aiPreviousNodeData =
        aiPreviousNodeId
          ? results[aiPreviousNodeId]
          : null;

      const aiInput = `
You are an AI agent inside an automation workflow.

INSTRUCTION:
${prompt}

DATA FROM PREVIOUS WORKFLOW NODE:
${JSON.stringify(aiPreviousNodeData, null, 2)}

Process the data above according to the instruction.
Do not ask the user to provide the data.
Return the result directly.
`;

      const response = await openai.responses.create({
        model: "openrouter/free",
        input: aiInput,
      });

      const aiResponse = response.output_text;

      results[node.id] = {
        type: "ai",
        prompt,
        input: aiPreviousNodeData,
        response: aiResponse,
        status: "completed",
      };

      console.log("AI AGENT RESULT:", aiResponse);
    }

    // ACTION

    else if (
      node.type === "action" ||
      node.id === "action-1"
    ) {
      const actionPreviousNodeId =
        executionOrder.length >= 2
          ? executionOrder[executionOrder.length - 2]
          : null;

      const actionPreviousNodeResult =
        actionPreviousNodeId
          ? results[actionPreviousNodeId]
          : null;

      const actionMessage =
        node.data?.message?.trim() ||
        actionPreviousNodeResult?.response ||
        "";

      const actionRecipient =
        node.data?.recipient?.trim() || "";

      const actionType =
        node.data?.action ??
        node.data?.service ??
        "unknown";

      const executionResult = await executeAction({
        action: actionType,
        service: node.data?.service ?? "telegram",
        recipient: actionRecipient,
        message: actionMessage,
      });

      if (
        executionResult &&
        "success" in executionResult &&
        executionResult.success === false
      ) {
        throw new Error("Action execution failed");
      }

      results[node.id] = {
        type: "action",
        ...executionResult,
      };

      console.log("ACTION RESULT:", executionResult);
    }

    // OTHER NODE TYPES

    else {
      results[node.id] = {
        type: node.type,
        status: "completed",
      };
    }

    const nextNodes =
      adjacency.get(currentId) ?? [];

    for (const nextId of nextNodes) {
      if (!visited.has(nextId)) {
        queue.push(nextId);
      }
    }
  }

  console.log("WORKFLOW EXECUTION ORDER:", executionOrder);
  console.log("WORKFLOW RESULTS:", results);

  return {
    workflowId: workflow.id,
    workflowName: workflow.name ?? "Untitled workflow",
    executionOrder,
    results,
    status: "completed",
  };
}

// ========================================
// KEYWORD MATCHING
// ========================================

function matchWorkflowKeywords(
  workflow: Workflow,
  email: TriggerEmail
) {
  const triggerNode = workflow.nodes.find(
    (node) =>
      node.type === "trigger" ||
      node.id === "trigger-1"
  );

  const keywords = (
    triggerNode?.data?.keywords ?? []
  )
    .map((keyword) => keyword.trim().toLowerCase())
    .filter(Boolean);

  if (keywords.length === 0) {
    return {
      matched: false,
      matchedKeywords: [],
      reason: "No keywords configured",
    };
  }

  const emailText = [
    email.subject ?? "",
    email.from ?? "",
    email.body ?? "",
  ]
    .join(" ")
    .toLowerCase();

  const matchedKeywords = keywords.filter(
    (keyword) => emailText.includes(keyword)
  );

  return {
    matched: matchedKeywords.length > 0,
    matchedKeywords,
    reason:
      matchedKeywords.length > 0
        ? "Keywords matched"
        : "No configured keywords matched",
  };
}

// ========================================
// POST API
// ========================================

export async function POST(request: Request) {
  try {
    const requestData = await request.json();

    // ====================================
    // MODE 1: GMAIL EMAIL EXECUTION
    // Supports manual and webhook messages
    // ====================================

    if (requestData.emailId || requestData.email) {
      const emailAddress = "bhatmusaibh02@gmail.com";

      let selectedEmail: TriggerEmail | undefined;

      // AUTOMATIC MODE:
      // The webhook supplies the exact Gmail message.

      if (requestData.email) {
        selectedEmail = requestData.email as TriggerEmail;
      }

      // MANUAL MODE:
      // Find the selected message among recent emails.

      else if (requestData.emailId) {
        const emails = await getLatestEmails(
          emailAddress,
          20
        );

        selectedEmail = emails.find(
          (email) => email.id === requestData.emailId
        ) as TriggerEmail | undefined;
      }

      if (!selectedEmail || !selectedEmail.id) {
        return NextResponse.json(
          {
            success: false,
            error: "Gmail message not found",
          },
          { status: 404 }
        );
      }

      const savedWorkflows: Workflow[] =
        await getWorkflows();

      const matchingWorkflows: Workflow[] = [];
      const skippedWorkflows: any[] = [];

      // CHECK ALL WORKFLOWS

      for (const workflow of savedWorkflows) {
        const workflowName =
          workflow.name ?? "Untitled workflow";

        const startedAt = new Date().toISOString();

        // DRAFT CHECK

        if (workflow.isActive !== true) {
          const reason = "Workflow is not published";

          skippedWorkflows.push({
            workflowId: workflow.id,
            workflowName,
            reason,
          });

          await logHistory({
            workflowId: workflow.id,
            workflowName,
            emailId: selectedEmail.id,
            emailSubject: selectedEmail.subject ?? "",
            status: "skipped",
            reason,
            startedAt,
            completedAt: new Date().toISOString(),
          });

          continue;
        }

        // TRIGGER CHECK

        const triggerNode = workflow.nodes?.find(
          (node) =>
            node.type === "trigger" ||
            node.id === "trigger-1"
        );

        if (!triggerNode) {
          const reason = "No trigger node found";

          skippedWorkflows.push({
            workflowId: workflow.id,
            workflowName,
            reason,
          });

          await logHistory({
            workflowId: workflow.id,
            workflowName,
            emailId: selectedEmail.id,
            emailSubject: selectedEmail.subject ?? "",
            status: "skipped",
            reason,
            startedAt,
            completedAt: new Date().toISOString(),
          });

          continue;
        }

        if (triggerNode.data?.event !== "new_email") {
          const reason = "Not a Gmail trigger";

          skippedWorkflows.push({
            workflowId: workflow.id,
            workflowName,
            reason,
          });

          await logHistory({
            workflowId: workflow.id,
            workflowName,
            emailId: selectedEmail.id,
            emailSubject: selectedEmail.subject ?? "",
            status: "skipped",
            reason,
            startedAt,
            completedAt: new Date().toISOString(),
          });

          continue;
        }

        // KEYWORD CHECK

        const match = matchWorkflowKeywords(
          workflow,
          selectedEmail
        );

        if (!match.matched) {
          skippedWorkflows.push({
            workflowId: workflow.id,
            workflowName,
            reason: match.reason,
          });

          await logHistory({
            workflowId: workflow.id,
            workflowName,
            emailId: selectedEmail.id,
            emailSubject: selectedEmail.subject ?? "",
            status: "skipped",
            reason: match.reason,
            startedAt,
            completedAt: new Date().toISOString(),
          });

          continue;
        }

        matchingWorkflows.push(workflow);
      }

      // ==================================
      // EXECUTE MATCHING WORKFLOWS
      // ==================================

      const executionResults: any[] = [];

      for (const workflow of matchingWorkflows) {
        let claimed = false;

        const workflowName =
          workflow.name ?? "Untitled workflow";

        const startedAt = new Date().toISOString();

        try {
          // CLAIM UNIQUE WORKFLOW + EMAIL

          claimed = await claimWorkflowExecution(
            workflow.id,
            selectedEmail.id
          );

          if (!claimed) {
            const reason =
              "Duplicate email already processed or processing";

            skippedWorkflows.push({
              workflowId: workflow.id,
              workflowName,
              reason,
            });

            await logHistory({
              workflowId: workflow.id,
              workflowName,
              emailId: selectedEmail.id,
              emailSubject: selectedEmail.subject ?? "",
              status: "duplicate",
              reason,
              startedAt,
              completedAt: new Date().toISOString(),
            });

            continue;
          }

          // EXECUTE

          const result = await executeSingleWorkflow(
            workflow,
            selectedEmail as Record<string, unknown>
          );

          // MARK COMPLETED

          await completeWorkflowExecution(
            workflow.id,
            selectedEmail.id
          );

          executionResults.push({
            ...result,
            matched: true,
            status: "completed",
          });

          await logHistory({
            workflowId: workflow.id,
            workflowName,
            emailId: selectedEmail.id,
            emailSubject: selectedEmail.subject ?? "",
            status: "completed",
            startedAt,
            completedAt: new Date().toISOString(),
          });
        } catch (error) {
          console.error(
            "WORKFLOW EXECUTION FAILED:",
            workflowName,
            error
          );

          if (claimed) {
            try {
              await releaseWorkflowExecution(
                workflow.id,
                selectedEmail.id
              );
            } catch (releaseError) {
              console.error(
                "FAILED TO RELEASE EXECUTION CLAIM:",
                releaseError
              );
            }
          }

          const errorMessage =
            error instanceof Error
              ? error.message
              : "Workflow execution failed";

          executionResults.push({
            workflowId: workflow.id,
            workflowName,
            status: "failed",
            error: errorMessage,
          });

          await logHistory({
            workflowId: workflow.id,
            workflowName,
            emailId: selectedEmail.id,
            emailSubject: selectedEmail.subject ?? "",
            status: "failed",
            error: errorMessage,
            startedAt,
            completedAt: new Date().toISOString(),
          });
        }
      }

      // SUMMARY

      const completed = executionResults.filter(
        (item) => item.status === "completed"
      ).length;

      const failed = executionResults.filter(
        (item) => item.status === "failed"
      ).length;

      return NextResponse.json({
        success: true,
        message: "Gmail email processed successfully",

        email: {
          id: selectedEmail.id,
          subject: selectedEmail.subject,
          from: selectedEmail.from,
        },

        summary: {
          totalWorkflows: savedWorkflows.length,
          matched: matchingWorkflows.length,
          completed,
          failed,
          skipped: skippedWorkflows.length,
        },

        executionResults,
        skippedWorkflows,
      });
    }

    // ====================================
    // MODE 2: MANUAL TEST
    // ====================================

    const incomingNodes: WorkflowNode[] =
      Array.isArray(requestData.nodes)
        ? requestData.nodes
        : [];

    const incomingEdges: WorkflowEdge[] =
      Array.isArray(requestData.edges)
        ? requestData.edges
        : [];

    if (!incomingNodes.length) {
      return NextResponse.json(
        {
          success: false,
          error: "No workflow nodes provided",
        },
        { status: 400 }
      );
    }

    const savedWorkflows: Workflow[] =
      await getWorkflows();

    const nodeSignature = (nodes: WorkflowNode[]) =>
      nodes
        .map(
          (node) =>
            `${node.id}:${node.type ?? ""}:${JSON.stringify(
              node.data ?? {}
            )}`
        )
        .sort()
        .join("|");

    const edgeSignature = (edges: WorkflowEdge[]) =>
      edges
        .map(
          (edge) => `${edge.source}->${edge.target}`
        )
        .sort()
        .join("|");

    const requestedId =
      typeof requestData.id === "string"
        ? requestData.id
        : "";

    const matchedSavedWorkflow =
      savedWorkflows.find(
        (item) => item.id === requestedId
      ) ??
      [...savedWorkflows].reverse().find(
        (item) =>
          nodeSignature(item.nodes ?? []) ===
            nodeSignature(incomingNodes) &&
          edgeSignature(item.edges ?? []) ===
            edgeSignature(incomingEdges)
      );

    const workflow: Workflow = {
      id:
        requestedId ||
        matchedSavedWorkflow?.id ||
        `manual-test-${Date.now()}`,
      name:
        (typeof requestData.name === "string" &&
        requestData.name.trim()) ||
        matchedSavedWorkflow?.name ||
        "Manual test",
      nodes: incomingNodes,
      edges: incomingEdges,
    };

    const triggerData =
      requestData.triggerData ?? {};

    const startedAt = new Date().toISOString();

    try {
      const result = await executeSingleWorkflow(
        workflow,
        triggerData
      );

      await logHistory({
        workflowId: workflow.id,
        workflowName:
          workflow.name ?? "Untitled workflow",
        emailId: "manual-test",
        emailSubject: "Manual test execution",
        status: "completed",
        startedAt,
        completedAt: new Date().toISOString(),
      });

      return NextResponse.json({
        success: true,
        message: "Workflow executed successfully!",
        ...result,
      });
    } catch (executionError) {
      const errorMessage =
        executionError instanceof Error
          ? executionError.message
          : "Workflow execution failed";

      await logHistory({
        workflowId: workflow.id,
        workflowName:
          workflow.name ?? "Untitled workflow",
        emailId: "manual-test",
        emailSubject: "Manual test execution",
        status: "failed",
        error: errorMessage,
        startedAt,
        completedAt: new Date().toISOString(),
      });

      return NextResponse.json(
        {
          success: false,
          error: errorMessage,
          workflowId: workflow.id,
          workflowName: workflow.name,
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error(
      "WORKFLOW EXECUTION ERROR:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to execute workflow",
      },
      { status: 500 }
    );
  }
}
