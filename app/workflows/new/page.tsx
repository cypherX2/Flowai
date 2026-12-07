"use client";

import Link from "next/link";
import FlowAILogo from "@/components/FlowAILogo";

import {
  useCallback,
  useEffect,
  useState,
  type DragEvent,
  type MouseEvent,
} from "react";

import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  addEdge,
  useNodesState,
  useEdgesState,
  type Connection,
  type Edge,
  type Node,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

/* =========================
   NODE DATA
========================= */

type WorkflowNodeData = {
  label: string;
  title: string;
  description: string;
  prompt?: string;
  event?: string;
  service?: string;
  action?: string;
  recipient?: string;
  message?: string;
  output?: unknown;
  keywords?: string[];
};

/* =========================
   FLOW NODE
========================= */

function FlowNode({
  label,
  title,
  description,
}: {
  label: string;
  title: string;
  description: string;
}) {
  return (
    <div
      style={{
        width: 155,
        background: "#ffffff",
        border: "1px solid #dededb",
        borderRadius: 14,
        padding: "11px 12px",
        boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{
          width: 8,
          height: 8,
          background: "#111",
          border: "2px solid white",
        }}
      />

      <div
        style={{
          fontSize: 8,
          fontWeight: 900,
          letterSpacing: "1.4px",
          color: "#999",
          marginBottom: 7,
        }}
      >
        {label}
      </div>

      <div
        style={{
          fontSize: 12,
          fontWeight: 800,
          color: "#111",
          marginBottom: 4,
        }}
      >
        {title}
      </div>

      <div
        style={{
          fontSize: 9,
          color: "#999",
          lineHeight: 1.4,
        }}
      >
        {description}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        style={{
          width: 8,
          height: 8,
          background: "#111",
          border: "2px solid white",
        }}
      />
    </div>
  );
}

/* =========================
   NODE TYPES
========================= */

function TriggerNode() {
  return (
    <FlowNode
      label="TRIGGER"
      title="Trigger"
      description="Start your workflow"
    />
  );
}

function AINode() {
  return (
    <FlowNode
      label="FLOWAI"
      title="AI Agent"
      description="Process information with AI"
    />
  );
}

function ActionNode() {
  return (
    <FlowNode
      label="ACTION"
      title="Action"
      description="Perform an action"
    />
  );
}

const nodeTypes = {
  trigger: TriggerNode,
  ai: AINode,
  action: ActionNode,
};

/* =========================
   INITIAL WORKFLOW
========================= */

const initialNodes: Node<WorkflowNodeData>[] = [
  {
    id: "trigger-1",
    type: "trigger",
    position: {
      x: 180,
      y: 260,
    },
    data: {
  label: "TRIGGER",
  title: "Trigger",
  description: "Start your workflow",
  event: "new_email",
  keywords: [],
  output: {
    subject: "Interview opportunity",
    from: "company@example.com",
    body: "We would like to invite you for an interview.",
  },
  },
},
  {
    id: "ai-1",
    type: "ai",
    position: {
      x: 430,
      y: 260,
    },
    data: {
      label: "FLOWAI",
      title: "AI Agent",
      description: "Process information with AI",
      prompt: "",
      service: "flowai",
    },
  },

  {
    id: "action-1",
    type: "action",
    position: {
      x: 680,
      y: 260,
    },
    data: {
  label: "ACTION",
  title: "Action",
  description: "Send or perform an action",
  service: "telegram",
  action: "send_message",
  recipient: "",
  message: "",
},
  },
];

const initialEdges: Edge[] = [
  {
    id: "trigger-ai",
    source: "trigger-1",
    target: "ai-1",
    animated: true,
    style: {
      stroke: "#777",
      strokeWidth: 1.5,
    },
  },

  {
    id: "ai-action",
    source: "ai-1",
    target: "action-1",
    animated: true,
    style: {
      stroke: "#777",
      strokeWidth: 1.5,
    },
  },
];

/* =========================
   PAGE
========================= */

export default function NewWorkflowPage() {
  const [nodes, setNodes, onNodesChange] =
  useNodesState<Node<WorkflowNodeData>>(initialNodes);

  const [edges, setEdges, onEdgesChange] =
    useEdgesState(initialEdges);

  const [selectedNode, setSelectedNode] =
    useState<Node<WorkflowNodeData> | null>(null);

  const [nodeCount, setNodeCount] =
    useState(10);

  const [workflowName, setWorkflowName] =
    useState("Untitled workflow");

  // Generate these values only when Save is clicked, not during prerendering.
  const [workflowId, setWorkflowId] = useState("");
  const [workflowCreatedAt, setWorkflowCreatedAt] = useState("");
  const [isActive, setIsActive] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingWorkflow, setIsLoadingWorkflow] = useState(false);

  // Open an existing workflow with /workflows/new?id=<workflow-id>.
  useEffect(() => {
    const existingId = new URLSearchParams(window.location.search).get("id");
    if (!existingId) return;

    let cancelled = false;

    async function loadWorkflow() {
      setIsLoadingWorkflow(true);
      try {
        const response = await fetch("/api/workflows", { cache: "no-store" });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Could not load workflows");
        }

        const savedWorkflows = Array.isArray(result)
          ? result
          : result.workflows ?? [];

        const saved = savedWorkflows.find(
          (workflow: {
            id: string;
            name?: string;
            nodes?: Node<WorkflowNodeData>[];
            edges?: Edge[];
            isActive?: boolean;
            createdAt?: string;
          }) => workflow.id === existingId
        );

        if (!saved) throw new Error("The requested workflow was not found.");
        if (cancelled) return;

        const loadedNodes = Array.isArray(saved.nodes) ? saved.nodes : [];
        const loadedEdges = Array.isArray(saved.edges) ? saved.edges : [];

        setWorkflowId(saved.id);
        setWorkflowName(saved.name || "Untitled workflow");
        setWorkflowCreatedAt(saved.createdAt || "");
        setIsActive(Boolean(saved.isActive));
        setNodes(loadedNodes);
        setEdges(loadedEdges);
        setNodeCount(loadedNodes.length + 1);
        setSelectedNode(null);
      } catch (error) {
        if (!cancelled) {
          alert(error instanceof Error ? error.message : "Could not load workflow.");
        }
      } finally {
        if (!cancelled) setIsLoadingWorkflow(false);
      }
    }

    loadWorkflow();
    return () => {
      cancelled = true;
    };
  }, [setEdges, setNodes]);

  /* =========================
     NODE CLICK
  ========================= */

  const handleNodeClick = useCallback(
    (
      _: MouseEvent,
      node: Node<WorkflowNodeData>
    ) => {
      setSelectedNode(node);
    },
    []
  );

  /* =========================
     CONNECTION
  ========================= */

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((currentEdges) =>
        addEdge(
          {
            ...connection,
            animated: true,
            style: {
              stroke: "#777",
              strokeWidth: 1.5,
            },
          },
          currentEdges
        )
      );
    },
    [setEdges]
  );

  /* =========================
     DRAG START
  ========================= */

  function onDragStart(
    event: DragEvent,
    type: string
  ) {
    event.dataTransfer.setData(
      "application/reactflow",
      type
    );

    event.dataTransfer.effectAllowed = "move";
  }

  /* =========================
     DRAG OVER
  ========================= */

  function onDragOver(event: DragEvent) {
    event.preventDefault();

    event.dataTransfer.dropEffect = "move";
  }

  /* =========================
     DROP
  ========================= */

  function onDrop(event: DragEvent) {
    event.preventDefault();

    const type =
      event.dataTransfer.getData(
        "application/reactflow"
      );

    if (!type) return;

    const bounds =
      event.currentTarget.getBoundingClientRect();

    let data: WorkflowNodeData;

    if (type === "trigger") {
      data = {
        label: "TRIGGER",
        title: "Trigger",
        description: "Start your workflow",
        event: "new_email",
        keywords: [],
      };
    } else if (type === "ai") {
      data = {
        label: "FLOWAI",
        title: "AI Agent",
        description: "Process information with AI",
        prompt: "",
        service: "flowai",
      };
    } else {
      data = {
         label: "ACTION",
         title: "Action",
         description: "Perform an action",
         service: "telegram",
         action: "send_message",
         recipient: "",
         message: "",
      };
    }

    const newNode: Node<WorkflowNodeData> = {
      id: `${type}-${nodeCount}`,
      type,
      position: {
        x:
          event.clientX -
          bounds.left -
          75,

        y:
          event.clientY -
          bounds.top -
          35,
      },
      data,
    };

    setNodes((currentNodes) => [
      ...currentNodes,
      newNode,
    ]);

    setNodeCount(
      (count) => count + 1
    );
  }

  /* =========================
     UPDATE NODE DATA
  ========================= */

  function updateNodeData(
    nodeId: string,
    changes: Partial<WorkflowNodeData>
  ) {
    setNodes((currentNodes) =>
      currentNodes.map((node) =>
        node.id === nodeId
          ? {
              ...node,
              data: {
                ...node.data,
                ...changes,
              },
            }
          : node
      )
    );

    setSelectedNode((currentNode) =>
      currentNode &&
      currentNode.id === nodeId
        ? {
            ...currentNode,
            data: {
              ...currentNode.data,
              ...changes,
            },
          }
        : currentNode
    );
  }

  /* =========================
     DELETE NODE
  ========================= */

  function deleteSelectedNode() {
    if (!selectedNode) return;

    setNodes((currentNodes) =>
      currentNodes.filter(
        (node) =>
          node.id !== selectedNode.id
      )
    );

    setEdges((currentEdges) =>
      currentEdges.filter(
        (edge) =>
          edge.source !==
            selectedNode.id &&
          edge.target !==
            selectedNode.id
      )
    );

    setSelectedNode(null);
  }

  /* =========================
     SAVE WORKFLOW
  ========================= */

  async function saveWorkflow(nextActive = isActive) {
    if (isSaving) return;

    setIsSaving(true);

    try {
      const currentId = workflowId || crypto.randomUUID();
      const currentCreatedAt =
        workflowCreatedAt || new Date().toISOString();

      if (!workflowId) {
        setWorkflowId(currentId);
        setWorkflowCreatedAt(currentCreatedAt);
      }

      const workflow = {
        id: currentId,
        name: workflowName.trim() || "Untitled workflow",
        nodes,
        edges,
        isActive: nextActive,
        createdAt: currentCreatedAt,
        updatedAt: new Date().toISOString(),
      };

      const response = await fetch("/api/workflows", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(workflow),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not save workflow");
      }

      setIsActive(nextActive);
      console.log("SAVED WORKFLOW:", result.workflow);

      alert(
        nextActive
          ? "Workflow published and activated successfully!"
          : "Workflow saved successfully!"
      );
    } catch (error) {
      console.error("SAVE WORKFLOW ERROR:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to save workflow."
      );
    } finally {
      setIsSaving(false);
    }
  }

  /* =========================
     TEST WORKFLOW
  ========================= */

  async function testWorkflow() {
    try {
      console.log("Sending workflow to backend...");

      const response = await fetch("/api/workflows/execute", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nodes,
          edges,
          triggerData: {
            subject: "Interview opportunity",
            from: "hr@company.com",
            body: "We reviewed your profile and would like to schedule a technical interview.",
          },
        }),
      });

      const responseText = await response.text();

      console.log("Backend status:", response.status);
      console.log("Backend response:", responseText);

      if (!responseText) {
        alert(
          `Backend returned an empty response.\\n\\nStatus: ${response.status}`
        );
        return;
      }

      let result: {
        error?: string;
        executionOrder?: string[];
      };

      try {
        result = JSON.parse(responseText);
      } catch {
        alert(
          `Backend did not return JSON.\\n\\nStatus: ${response.status}\\n\\nResponse:\\n${responseText}`
        );
        return;
      }

      if (!response.ok) {
        alert(result.error || "Workflow execution failed.");
        return;
      }

      console.log("FLOWAI EXECUTION RESULT:", result);

      alert(
        `Workflow executed successfully!\\n\\nExecution order:\\n${(result.executionOrder ?? []).join(" → ")}`
      );
    } catch (error) {
      console.error("Workflow execution error:", error);
      alert("Could not connect to the workflow execution server.");
    }
  }

  /* =========================
     RENDER
  ========================= */

  return (
    <main
      style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        overflow: "hidden",
        background: "#f7f7f5",
        fontFamily:
          "Arial, Helvetica, sans-serif",
      }}
    >
      {/* ======================
          SIDEBAR
      ====================== */}

      <aside
        style={{
          width: 188,
          height: "100vh",
          flexShrink: 0,
          background: "#fff",
          borderRight:
            "1px solid #e7e7e4",
          display: "flex",
          flexDirection: "column",
          zIndex: 10,
        }}
      >
        {/* SHARED FLOWAI BRAND */}

        <div
          style={{
            height: 64,
            padding: "0 14px",
            display: "flex",
            alignItems: "center",
            borderBottom: "1px solid #eeeeeb",
            flexShrink: 0,
          }}
        >
          <FlowAILogo href="/workflows" />
        </div>

        {/* TOOLS */}

        <div
          style={{
            padding: "22px 14px",
          }}
        >
          <div
            style={{
              paddingLeft: 7,
              fontSize: 8,
              fontWeight: 900,
              letterSpacing: "1.5px",
              color: "#aaa",
              marginBottom: 10,
            }}
          >
            BUILD
          </div>

          <Tool
            icon="⚡"
            title="Trigger"
            description="Start your workflow"
            background="#fff4df"
            color="#d98400"
            type="trigger"
            onDragStart={onDragStart}
          />

          <Tool
            icon="✦"
            title="AI Agent"
            description="Process with AI"
            background="#f0ebff"
            color="#7655df"
            type="ai"
            onDragStart={onDragStart}
          />

          <Tool
            icon="→"
            title="Action"
            description="Do something"
            background="#e8f7ef"
            color="#258552"
            type="action"
            onDragStart={onDragStart}
          />
        </div>

        {/* HELP */}

        <div
          style={{
            marginTop: "auto",
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#f7f7f5",
              border:
                "1px solid #e9e9e6",
              borderRadius: 12,
              padding: 13,
            }}
          >
            <div
              style={{
                fontSize: 9,
                fontWeight: 900,
                marginBottom: 5,
              }}
            >
              Build your automation
            </div>

            <div
              style={{
                fontSize: 8,
                color: "#999",
                lineHeight: 1.5,
              }}
            >
              Drag nodes onto the
              canvas and connect
              them to build your
              workflow.
            </div>
          </div>
        </div>
      </aside>

      {/* ======================
          WORKSPACE
      ====================== */}

      <section
        style={{
          position: "relative",
          flex: 1,
          minWidth: 0,
          height: "100vh",
        }}
      >
        {/* TOP BAR */}

        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 54,
            zIndex: 20,
            display: "flex",
            alignItems: "center",
            justifyContent:
              "space-between",
            padding: "0 16px",
            background:
              "rgba(255,255,255,0.94)",
            borderBottom:
              "1px solid #e5e5e2",
            backdropFilter:
              "blur(12px)",
          }}
        >
          {/* LEFT */}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 11,
            }}
          >
            <Link
              href="/workflows"
              aria-label="Back to workflows"
              style={{
                width: 30,
                height: 30,
                border: "1px solid #e5e5e2",
                borderRadius: 8,
                background: "#fff",
                color: "#171719",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                textDecoration: "none",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              ←
            </Link>

            <div>
              <input
                value={workflowName}
                onChange={(e) =>
                  setWorkflowName(
                    e.target.value
                  )
                }
                style={{
                  border: "none",
                  outline: "none",
                  background:
                    "transparent",
                  fontSize: 11,
                  fontWeight: 900,
                  width: 180,
                }}
              />

              <div
                style={{
                  fontSize: 8,
                  color: isActive ? "#258552" : "#999",
                }}
              >
                {isLoadingWorkflow ? "Loading workflow..." : isActive ? "Active · Published" : workflowId ? "Draft · Saved" : "Draft · Not saved"}
              </div>
            </div>
          </div>

          {/* ACTIONS */}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <button
              onClick={testWorkflow}
              style={{
                border: "none",
                background:
                  "transparent",
                fontSize: 9,
                color: "#555",
                padding: "7px 9px",
                cursor: "pointer",
              }}
            >
              Test
            </button>

            <button
              onClick={() => saveWorkflow(isActive)}
              disabled={isSaving || isLoadingWorkflow}
              style={{
                border: "none",
                background: "#111",
                color: "#fff",
                borderRadius: 7,
                padding:
                  "7px 11px",
                fontSize: 9,
                fontWeight: 800,
                cursor: isSaving || isLoadingWorkflow ? "not-allowed" : "pointer",
                opacity: isSaving || isLoadingWorkflow ? 0.6 : 1,
              }}
            >
              {isSaving ? "Saving..." : "Save"}
            </button>

            {isActive && (
              <button
                onClick={() => saveWorkflow(false)}
                disabled={isSaving || isLoadingWorkflow}
                style={{
                  border: "1px solid #dededb",
                  background: "#fff",
                  color: "#555",
                  borderRadius: 7,
                  padding: "7px 11px",
                  fontSize: 9,
                  fontWeight: 800,
                  cursor: isSaving || isLoadingWorkflow ? "not-allowed" : "pointer",
                  opacity: isSaving || isLoadingWorkflow ? 0.6 : 1,
                }}
              >
                Unpublish
              </button>
            )}

            <button
              onClick={() => saveWorkflow(true)}
              disabled={isSaving || isLoadingWorkflow}
              style={{
                border: "none",
                background:
                  "#7655df",
                color: "#fff",
                borderRadius: 7,
                padding:
                  "7px 11px",
                fontSize: 9,
                fontWeight: 800,
                cursor: isSaving || isLoadingWorkflow ? "not-allowed" : "pointer",
                opacity: isSaving || isLoadingWorkflow ? 0.6 : 1,
              }}
            >
              {isActive ? "Update & Publish" : "Publish"}
            </button>
          </div>
        </div>

        {/* CANVAS */}

        <div
          style={{
            width: "100%",
            height: "100%",
          }}
          onDragOver={onDragOver}
          onDrop={onDrop}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodeClick={handleNodeClick}
            nodeTypes={nodeTypes}
            onNodesChange={
              onNodesChange
            }
            onEdgesChange={
              onEdgesChange
            }
            onConnect={onConnect}
            onPaneClick={() =>
              setSelectedNode(null)
            }
            fitView
            fitViewOptions={{
              padding: 0.25,
            }}
          >
            <Background
              gap={24}
              size={1}
              color="#d5d5d2"
            />

            <Controls />
          </ReactFlow>
        </div>

        {/* ======================
            CONFIG PANEL
        ====================== */}

        {selectedNode && (
          <div
            style={{
              position: "absolute",
              top: 54,
              right: 0,
              width: 230,
              height:
                "calc(100% - 54px)",
              background: "#fff",
              borderLeft:
                "1px solid #e5e5e2",
              zIndex: 15,
              padding: 18,
              boxSizing:
                "border-box",
              overflowY: "auto",
            }}
          >
            {/* HEADER */}

            <div
              style={{
                fontSize: 8,
                fontWeight: 900,
                letterSpacing:
                  "1.4px",
                color: "#999",
                marginBottom: 7,
              }}
            >
              CONFIGURATION
            </div>

            <h2
              style={{
                margin:
                  "0 0 6px",
                fontSize: 16,
                fontWeight: 900,
                color: "#111",
              }}
            >
              {selectedNode.data.title}
            </h2>

            <p
              style={{
                margin:
                  "0 0 24px",
                fontSize: 9,
                lineHeight: 1.5,
                color: "#999",
              }}
            >
              Configure this
              workflow step.
            </p>

            {/* NODE TYPE */}

            <div
              style={{
                fontSize: 7,
                fontWeight: 900,
                letterSpacing:
                  "1.4px",
                color: "#999",
                marginBottom: 7,
              }}
            >
              NODE TYPE
            </div>

            <div
              style={{
                padding: "10px",
                border:
                  "1px solid #dededb",
                borderRadius: 8,
                background:
                  "#fafaf9",
                fontSize: 9,
                color: "#555",
                marginBottom: 18,
              }}
            >
              {selectedNode.data.label}
            </div>

            {/* DESCRIPTION */}

            <div
              style={{
                fontSize: 7,
                fontWeight: 900,
                letterSpacing:
                  "1.4px",
                color: "#999",
                marginBottom: 7,
              }}
            >
              DESCRIPTION
            </div>

            <div
              style={{
                padding: "10px",
                border:
                  "1px solid #dededb",
                borderRadius: 8,
                background:
                  "#fafaf9",
                fontSize: 9,
                color: "#777",
                lineHeight: 1.5,
                marginBottom: 20,
              }}
            >
              {
                selectedNode
                  .data
                  .description
              }
            </div>

            {/* ======================
                AI AGENT
            ====================== */}

            {selectedNode.type === "ai" && (
              <>
                <div
                  style={{
                    fontSize: 7,
                    fontWeight: 900,
                    letterSpacing:
                      "1.4px",
                    color: "#999",
                    marginBottom: 7,
                  }}
                >
                  PROMPT
                </div>

                <textarea
                  placeholder="Enter instructions for this node..."
                  value={
                    selectedNode
                      .data
                      .prompt ??
                    ""
                  }
                  onChange={(e) =>
                    updateNodeData(
                      selectedNode.id,
                      {
                        prompt:
                          e.target
                            .value,
                      }
                    )
                  }
                  style={{
                    width: "100%",
                    minHeight: 90,
                    boxSizing:
                      "border-box",
                    padding: 10,
                    border:
                      "1px solid #dededb",
                    borderRadius: 8,
                    background:
                      "#fff",
                    fontSize: 9,
                    fontFamily:
                      "inherit",
                    lineHeight: 1.5,
                    resize:
                      "vertical",
                    outline:
                      "none",
                  }}
                />

                <div
                  style={{
                    fontSize: 7,
                    fontWeight: 900,
                    letterSpacing:
                      "1.4px",
                    color: "#999",
                    marginTop: 18,
                    marginBottom: 7,
                  }}
                >
                  AI MODEL
                </div>

                <select
                  value={
                    selectedNode
                      .data
                      .service ??
                    "flowai"
                  }
                  onChange={(e) =>
                    updateNodeData(
                      selectedNode.id,
                      {
                        service:
                          e.target
                            .value,
                      }
                    )
                  }
                  style={{
                    width: "100%",
                    height: 34,
                    padding:
                      "0 9px",
                    border:
                      "1px solid #dededb",
                    borderRadius: 8,
                    background:
                      "#fff",
                    fontSize: 9,
                    outline:
                      "none",
                  }}
                >
                  <option value="flowai">
                    FlowAI Agent
                  </option>

                  <option value="gpt">
                    GPT Agent
                  </option>

                  <option value="claude">
                    Claude Agent
                  </option>
                </select>
              </>
            )}

            {/* ======================
                TRIGGER
            ====================== */}

            {selectedNode.type === "trigger" && (
              <>
                <div
                  style={{
                    fontSize: 7,
                    fontWeight: 900,
                    letterSpacing:
                      "1.4px",
                    color: "#999",
                    marginBottom: 7,
                  }}
                >
                  TRIGGER EVENT
                </div>

                <select
                  value={
                    selectedNode
                      .data
                      .event ??
                    "new_email"
                  }
                  onChange={(e) =>
                    updateNodeData(
                      selectedNode.id,
                      {
                        event:
                          e.target
                            .value,
                      }
                    )
                  }
                  style={{
                    width: "100%",
                    height: 34,
                    padding:
                      "0 9px",
                    border:
                      "1px solid #dededb",
                    borderRadius: 8,
                    background:
                      "#fff",
                    fontSize: 9,
                    outline:
                      "none",
                  }}
                >
                  <option value="new_email">
                    New email
                  </option>

                  <option value="webhook">
                    Webhook
                  </option>

                  <option value="schedule">
                    Schedule
                  </option>

                  <option value="form_submission">
                    Form submission
                  </option>
                </select>

                {selectedNode.data.event === "new_email" && (
                  <>
                    <div
                      style={{
                        fontSize: 7,
                        fontWeight: 900,
                        letterSpacing: "1.4px",
                        color: "#999",
                        marginTop: 18,
                        marginBottom: 7,
                      }}
                    >
                      EMAIL KEYWORDS
                    </div>

                    <textarea
                      placeholder="internship, interview, job offer"
                      value={(selectedNode.data.keywords ?? []).join(", ")}
                      onChange={(e) =>
                        updateNodeData(selectedNode.id, {
                          keywords: e.target.value
                            .split(",")
                            .map((keyword) => keyword.trim())
                            .filter(Boolean),
                        })
                      }
                      style={{
                        width: "100%",
                        minHeight: 75,
                        boxSizing: "border-box",
                        padding: 10,
                        border: "1px solid #dededb",
                        borderRadius: 8,
                        background: "#fff",
                        fontSize: 9,
                        fontFamily: "inherit",
                        lineHeight: 1.5,
                        resize: "vertical",
                        outline: "none",
                      }}
                    />

                    <div
                      style={{
                        marginTop: 8,
                        fontSize: 8,
                        color: "#999",
                        lineHeight: 1.5,
                      }}
                    >
                      Separate keywords with commas. An email matching any
                      keyword can trigger this workflow.
                    </div>
                  </>
                )}
              </>
            )}

            {/* ======================
                ACTION
            ====================== */}

            {selectedNode.type === "action" && (
              <>
                <div
                  style={{
                    fontSize: 7,
                    fontWeight: 900,
                    letterSpacing:
                      "1.4px",
                    color: "#999",
                    marginBottom: 7,
                  }}
                >
                  ACTION
                </div>

                <select
                  value={
                    selectedNode
                      .data
                      .service ??
                    "whatsapp"
                  }
                  onChange={(e) =>
                    updateNodeData(
                      selectedNode.id,
                      {
                        service:
                          e.target
                            .value,
                      }
                    )
                  }
                  style={{
                    width: "100%",
                    height: 34,
                    padding:
                      "0 9px",
                    border:
                      "1px solid #dededb",
                    borderRadius: 8,
                    background:
                      "#fff",
                    fontSize: 9,
                    outline:
                      "none",
                  }}
                >
                  <option value="whatsapp">
                    Send WhatsApp message
                  </option>
                  <option value="telegram">
                    Send Telegram message

                  </option>

                  <option value="email">
                    Send email
                  </option>

                  <option value="webhook">
                    Call webhook
                  </option>

                  <option value="notification">
                    Send notification
                  </option>
                </select>
                <div
  style={{
    fontSize: 7,
    fontWeight: 900,
    letterSpacing: "1.4px",
    color: "#999",
    marginTop: 18,
    marginBottom: 7,
  }}
>
  ACTION TYPE
</div>

<select
  value={
    selectedNode.data.action ??
    "send_message"
  }
  onChange={(e) =>
    updateNodeData(
      selectedNode.id,
      {
        action: e.target.value,
      }
    )
  }
  style={{
    width: "100%",
    height: 34,
    padding: "0 9px",
    border: "1px solid #dededb",
    borderRadius: 8,
    background: "#fff",
    fontSize: 9,
    outline: "none",
  }}
>
  <option value="send_message">
    Send Message
  </option>

  <option value="send_email">
    Send Email
  </option>

  <option value="create_task">
    Create Task
  </option>
</select>

<div
  style={{
    fontSize: 7,
    fontWeight: 900,
    letterSpacing: "1.4px",
    color: "#999",
    marginTop: 18,
    marginBottom: 7,
  }}
>
  RECIPIENT
</div>

<input
  type="text"
  placeholder="+91XXXXXXXXXX"
  value={
    selectedNode.data.recipient ?? ""
  }
  onChange={(e) =>
    updateNodeData(
      selectedNode.id,
      {
        recipient: e.target.value,
      }
    )
  }
  style={{
    width: "100%",
    height: 34,
    boxSizing: "border-box",
    padding: "0 9px",
    border: "1px solid #dededb",
    borderRadius: 8,
    background: "#fff",
    fontSize: 9,
    outline: "none",
  }}
/>

<div
  style={{
    fontSize: 7,
    fontWeight: 900,
    letterSpacing: "1.4px",
    color: "#999",
    marginTop: 18,
    marginBottom: 7,
  }}
>
  MESSAGE
</div>

<textarea
  placeholder="Use AI output"
  value={
    selectedNode.data.message ?? ""
  }
  onChange={(e) =>
    updateNodeData(
      selectedNode.id,
      {
        message: e.target.value,
      }
    )
  }
  style={{
    width: "100%",
    minHeight: 80,
    boxSizing: "border-box",
    padding: 10,
    border: "1px solid #dededb",
    borderRadius: 8,
    background: "#fff",
    fontSize: 9,
    fontFamily: "inherit",
    lineHeight: 1.5,
    resize: "vertical",
    outline: "none",
  }}
/>

<div
  style={{
    marginTop: 8,
    fontSize: 8,
    color: "#999",
    lineHeight: 1.5,
  }}
>
  Leave the message empty to use
  the AI agent's output.
</div>
              </>
            )}

            {/* DELETE */}

            <button
              onClick={
                deleteSelectedNode
              }
              style={{
                width: "100%",
                marginTop: 24,
                padding: 8,
                border:
                  "1px solid #eadada",
                background:
                  "#fff",
                color: "#b44",
                borderRadius: 7,
                fontSize: 8,
                fontWeight: 800,
                cursor:
                  "pointer",
              }}
            >
              Delete node
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

/* =========================
   TOOL
========================= */

function Tool({
  icon,
  title,
  description,
  background,
  color,
  type,
  onDragStart,
}: {
  icon: string;
  title: string;
  description: string;
  background: string;
  color: string;
  type: string;
  onDragStart: (
    event: DragEvent,
    type: string
  ) => void;
}) {
  return (
    <div
      draggable
      onDragStart={(event) =>
        onDragStart(
          event,
          type
        )
      }
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "9px 7px",
        marginBottom: 3,
        borderRadius: 10,
        cursor: "grab",
      }}
    >
      <div
        style={{
          width: 33,
          height: 33,
          borderRadius: 9,
          background,
          color,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 13,
          fontWeight: 800,
          flexShrink: 0,
        }}
      >
        {icon}
      </div>

      <div>
        <div
          style={{
            fontSize: 10,
            fontWeight: 800,
            marginBottom: 2,
          }}
        >
          {title}
        </div>

        <div
          style={{
            fontSize: 8,
            color: "#999",
          }}
        >
          {description}
        </div>
      </div>
    </div>
  );
}