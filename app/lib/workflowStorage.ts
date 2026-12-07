
import {
  readFile,
  writeFile,
  mkdir,
  rename,
} from "fs/promises";

import path from "path";
import { randomUUID } from "crypto";

const DATA_DIR = path.join(process.cwd(), "data");

const WORKFLOWS_FILE = path.join(
  DATA_DIR,
  "workflows.json"
);

const EXECUTIONS_FILE = path.join(
  DATA_DIR,
  "workflow-executions.json"
);

const HISTORY_FILE = path.join(
  DATA_DIR,
  "execution-history.json"
);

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

// Serialize file operations within this Node.js process.
let executionQueue: Promise<unknown> = Promise.resolve();

function serializeExecutionOperation<T>(
  operation: () => Promise<T>
): Promise<T> {
  const result = executionQueue.then(operation);

  executionQueue = result.catch(() => undefined);

  return result;
}

// ========================================
// WORKFLOW STORAGE
// ========================================

export async function getWorkflows() {
  try {
    const data = await readFile(
      WORKFLOWS_FILE,
      "utf-8"
    );

    const workflows = JSON.parse(data);

    return Array.isArray(workflows) ? workflows : [];
  } catch {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(WORKFLOWS_FILE, "[]");
    return [];
  }
}

export async function saveWorkflow(workflow: any) {
  await mkdir(DATA_DIR, { recursive: true });

  const workflows = await getWorkflows();

  const updatedWorkflows = workflows.filter(
    (item: any) => item.id !== workflow.id
  );

  updatedWorkflows.push(workflow);

  await writeFile(
    WORKFLOWS_FILE,
    JSON.stringify(updatedWorkflows, null, 2)
  );

  return workflow;
}

// ========================================
// EXECUTION STORAGE
// ========================================

async function getExecutionRecords(): Promise<ExecutionRecord[]> {
  try {
    const data = await readFile(
      EXECUTIONS_FILE,
      "utf-8"
    );

    const records = JSON.parse(data);

    return Array.isArray(records) ? records : [];
  } catch {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(EXECUTIONS_FILE, "[]");
    return [];
  }
}

async function writeExecutionRecords(
  records: ExecutionRecord[]
) {
  await mkdir(DATA_DIR, { recursive: true });

  const temporaryFile = `${EXECUTIONS_FILE}.tmp`;

  await writeFile(
    temporaryFile,
    JSON.stringify(records, null, 2)
  );

  await rename(temporaryFile, EXECUTIONS_FILE);
}

// ========================================
// DELETE WORKFLOW
// ========================================

export async function deleteWorkflow(
  workflowId: string
): Promise<boolean> {
  return serializeExecutionOperation(async () => {
    const workflows = await getWorkflows();

    const exists = workflows.some(
      (workflow: any) => workflow.id === workflowId
    );

    if (!exists) {
      return false;
    }

    // Remove only the selected workflow.
    const updatedWorkflows = workflows.filter(
      (workflow: any) => workflow.id !== workflowId
    );

    await mkdir(DATA_DIR, { recursive: true });

    const temporaryWorkflowFile = `${WORKFLOWS_FILE}.tmp`;

    await writeFile(
      temporaryWorkflowFile,
      JSON.stringify(updatedWorkflows, null, 2)
    );

    await rename(temporaryWorkflowFile, WORKFLOWS_FILE);

    // Remove execution-deduplication records for this workflow.
    // Keep execution history for audit purposes.
    const executionRecords = await getExecutionRecords();

    const updatedExecutionRecords = executionRecords.filter(
      (record) => record.workflowId !== workflowId
    );

    await writeExecutionRecords(updatedExecutionRecords);

    return true;
  });
}

// ========================================
// CLAIM EXECUTION
// ========================================

export async function claimWorkflowExecution(
  workflowId: string,
  emailId: string
): Promise<boolean> {
  return serializeExecutionOperation(async () => {
    const records = await getExecutionRecords();

    const key = JSON.stringify([workflowId, emailId]);

    const existing = records.find(
      (record) => record.key === key
    );

    if (existing) {
      const updatedAt = new Date(
        existing.updatedAt
      ).getTime();

      const tenMinutes = 10 * 60 * 1000;

      const isStale =
        existing.status === "processing" &&
        Date.now() - updatedAt > tenMinutes;

      if (
        existing.status === "completed" ||
        (existing.status === "processing" && !isStale)
      ) {
        return false;
      }
    }

    const now = new Date().toISOString();

    const newRecord: ExecutionRecord = {
      key,
      workflowId,
      emailId,
      status: "processing",
      createdAt: now,
      updatedAt: now,
    };

    const updatedRecords = records.filter(
      (record) => record.key !== key
    );

    updatedRecords.push(newRecord);

    await writeExecutionRecords(updatedRecords);

    return true;
  });
}

// ========================================
// COMPLETE EXECUTION
// ========================================

export async function completeWorkflowExecution(
  workflowId: string,
  emailId: string
) {
  return serializeExecutionOperation(async () => {
    const records = await getExecutionRecords();

    const key = JSON.stringify([workflowId, emailId]);

    const updatedRecords = records.map((record) => {
      if (record.key !== key) {
        return record;
      }

      return {
        ...record,
        status: "completed" as const,
        updatedAt: new Date().toISOString(),
      };
    });

    await writeExecutionRecords(updatedRecords);
  });
}

// ========================================
// RELEASE EXECUTION AFTER FAILURE
// ========================================

export async function releaseWorkflowExecution(
  workflowId: string,
  emailId: string
) {
  return serializeExecutionOperation(async () => {
    const records = await getExecutionRecords();

    const key = JSON.stringify([workflowId, emailId]);

    const updatedRecords = records.filter(
      (record) => record.key !== key
    );

    await writeExecutionRecords(updatedRecords);
  });
}

// ========================================
// GET EXECUTION HISTORY
// ========================================

export async function getExecutionHistory(): Promise<
  WorkflowHistoryRecord[]
> {
  try {
    const data = await readFile(
      HISTORY_FILE,
      "utf-8"
    );

    const history = JSON.parse(data);

    return Array.isArray(history) ? history : [];
  } catch {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(HISTORY_FILE, "[]");
    return [];
  }
}

// ========================================
// SAVE EXECUTION HISTORY
// ========================================

export async function saveExecutionHistory(
  record: Omit<WorkflowHistoryRecord, "id">
) {
  return serializeExecutionOperation(async () => {
    const history = await getExecutionHistory();

    const newRecord: WorkflowHistoryRecord = {
      id: randomUUID(),
      ...record,
    };

    const updatedHistory = [
      newRecord,
      ...history,
    ].slice(0, 1000);

    const temporaryFile = `${HISTORY_FILE}.tmp`;

    await writeFile(
      temporaryFile,
      JSON.stringify(updatedHistory, null, 2)
    );

    await rename(temporaryFile, HISTORY_FILE);

    return newRecord;
  });
}
