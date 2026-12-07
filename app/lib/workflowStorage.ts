
import { randomUUID } from "crypto";
import { createAdminClient } from "@/app/lib/supabase/admin";

type ExecutionRecord = {
  key: string;
  workflowId: string;
  emailId: string;
  status: "processing" | "completed";
  createdAt: string;
  updatedAt: string;
};

export type WorkflowHistoryRecord = {
  id: string;
  workflowId: string;
  workflowName: string;
  emailId?: string;
  emailSubject?: string;
  status: "completed" | "failed" | "skipped" | "duplicate";
  reason?: string;
  error?: string;
  startedAt: string;
  completedAt: string;
};

// ========================================
// WORKFLOW STORAGE
// ========================================

export async function getWorkflows() {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("flowai_workflows")
    .select("data")
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(
      `Failed to load workflows: ${error.message}`
    );
  }

  return (data ?? []).map((row) => row.data);
}

export async function saveWorkflow(workflow: any) {
  if (!workflow?.id) {
    throw new Error("Workflow ID is required");
  }

  const supabase = createAdminClient();

  const { error } = await supabase
    .from("flowai_workflows")
    .upsert(
      {
        id: String(workflow.id),
        data: workflow,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

  if (error) {
    throw new Error(
      `Failed to save workflow: ${error.message}`
    );
  }

  return workflow;
}

// ========================================
// DELETE WORKFLOW
// ========================================

export async function deleteWorkflow(
  workflowId: string
): Promise<boolean> {
  const supabase = createAdminClient();

  const { data: existing, error: lookupError } =
    await supabase
      .from("flowai_workflows")
      .select("id")
      .eq("id", workflowId)
      .maybeSingle();

  if (lookupError) {
    throw new Error(
      `Failed to find workflow: ${lookupError.message}`
    );
  }

  if (!existing) {
    return false;
  }

  const { error: workflowError } = await supabase
    .from("flowai_workflows")
    .delete()
    .eq("id", workflowId);

  if (workflowError) {
    throw new Error(
      `Failed to delete workflow: ${workflowError.message}`
    );
  }

  // Remove deduplication records but retain history.
  const { error: claimsError } = await supabase
    .from("flowai_execution_claims")
    .delete()
    .eq("workflow_id", workflowId);

  if (claimsError) {
    throw new Error(
      `Workflow deleted, but execution claims could not be deleted: ${claimsError.message}`
    );
  }

  return true;
}

// ========================================
// CLAIM EXECUTION
// ========================================

export async function claimWorkflowExecution(
  workflowId: string,
  emailId: string
): Promise<boolean> {
  const supabase = createAdminClient();

  const now = new Date().toISOString();

  const { error: insertError } = await supabase
    .from("flowai_execution_claims")
    .insert({
      workflow_id: workflowId,
      email_id: emailId,
      status: "processing",
      claimed_at: now,
      completed_at: null,
    });

  if (!insertError) {
    return true;
  }

  // A primary-key conflict means this execution was
  // previously claimed. Other errors should not be
  // treated as duplicates.
  if (insertError.code !== "23505") {
    throw new Error(
      `Failed to claim workflow execution: ${insertError.message}`
    );
  }

  const { data: existing, error: lookupError } =
    await supabase
      .from("flowai_execution_claims")
      .select("status, claimed_at")
      .eq("workflow_id", workflowId)
      .eq("email_id", emailId)
      .maybeSingle();

  if (lookupError) {
    throw new Error(
      `Failed to inspect execution claim: ${lookupError.message}`
    );
  }

  if (!existing) {
    return false;
  }

  if (existing.status === "completed") {
    return false;
  }

  const claimedAt = new Date(
    existing.claimed_at
  ).getTime();

  const tenMinutes = 10 * 60 * 1000;

  const isStale =
    existing.status === "processing" &&
    Date.now() - claimedAt > tenMinutes;

  if (!isStale) {
    return false;
  }

  // Compare the old claimed_at value so only one
  // concurrent retry can take over a stale claim.
  const { data: reclaimed, error: reclaimError } =
    await supabase
      .from("flowai_execution_claims")
      .update({
        status: "processing",
        claimed_at: now,
        completed_at: null,
      })
      .eq("workflow_id", workflowId)
      .eq("email_id", emailId)
      .eq("status", "processing")
      .eq("claimed_at", existing.claimed_at)
      .select("workflow_id")
      .maybeSingle();

  if (reclaimError) {
    throw new Error(
      `Failed to reclaim stale execution: ${reclaimError.message}`
    );
  }

  return Boolean(reclaimed);
}

// ========================================
// COMPLETE EXECUTION
// ========================================

export async function completeWorkflowExecution(
  workflowId: string,
  emailId: string
) {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("flowai_execution_claims")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("workflow_id", workflowId)
    .eq("email_id", emailId)
    .select("workflow_id")
    .maybeSingle();

  if (error) {
    throw new Error(
      `Failed to complete workflow execution: ${error.message}`
    );
  }

  if (!data) {
    throw new Error("Execution claim not found");
  }
}

// ========================================
// RELEASE EXECUTION AFTER FAILURE
// ========================================

export async function releaseWorkflowExecution(
  workflowId: string,
  emailId: string
) {
  const supabase = createAdminClient();

  const { error } = await supabase
    .from("flowai_execution_claims")
    .delete()
    .eq("workflow_id", workflowId)
    .eq("email_id", emailId)
    .eq("status", "processing");

  if (error) {
    throw new Error(
      `Failed to release execution claim: ${error.message}`
    );
  }
}

// ========================================
// GET EXECUTION HISTORY
// ========================================

export async function getExecutionHistory(): Promise<
  WorkflowHistoryRecord[]
> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("flowai_execution_history")
    .select("data")
    .order("created_at", { ascending: false })
    .limit(1000);

  if (error) {
    throw new Error(
      `Failed to load execution history: ${error.message}`
    );
  }

  return (data ?? []).map(
    (row) => row.data as WorkflowHistoryRecord
  );
}

// ========================================
// SAVE EXECUTION HISTORY
// ========================================

export async function saveExecutionHistory(
  record: Omit<WorkflowHistoryRecord, "id">
) {
  const supabase = createAdminClient();

  const newRecord: WorkflowHistoryRecord = {
    id: randomUUID(),
    ...record,
  };

  const { error } = await supabase
    .from("flowai_execution_history")
    .insert({
      id: newRecord.id,
      data: newRecord,
    });

  if (error) {
    throw new Error(
      `Failed to save execution history: ${error.message}`
    );
  }

  return newRecord;
}
