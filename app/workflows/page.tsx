
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import FlowAILogo from "@/components/FlowAILogo";
import {
  Activity,
  ArrowRight,
  Clock,
  GitBranch,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Trash2,
  Workflow as WorkflowIcon,
} from "lucide-react";
import "../dashboard.css";
import "./workflows.css";

interface SavedWorkflow {
  id: string;
  name?: string;
  nodes: any[];
  edges: any[];
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<SavedWorkflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // LOAD WORKFLOWS
  const loadWorkflows = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/workflows", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to load workflows");
      }

      const savedWorkflows = Array.isArray(result)
        ? result
        : result.workflows ?? [];

      setWorkflows(savedWorkflows);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading workflows"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkflows();
  }, [loadWorkflows]);

  // PUBLISH / UNPUBLISH
  async function togglePublish(workflow: SavedWorkflow) {
    setUpdatingId(workflow.id);
    setError("");

    try {
      const updatedWorkflow = {
        ...workflow,
        isActive: !workflow.isActive,
        updatedAt: new Date().toISOString(),
      };

      const response = await fetch("/api/workflows", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updatedWorkflow),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not update workflow");
      }

      setWorkflows((current) =>
        current.map((item) =>
          item.id === workflow.id ? updatedWorkflow : item
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update workflow"
      );
    } finally {
      setUpdatingId(null);
    }
  }

  // DELETE WORKFLOW
  async function handleDeleteWorkflow(workflow: SavedWorkflow) {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${
        workflow.name || "Untitled workflow"
      }"? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(workflow.id);
    setError("");

    try {
      const response = await fetch(
        `/api/workflows?id=${encodeURIComponent(workflow.id)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not delete workflow");
      }

      setWorkflows((current) =>
        current.filter((item) => item.id !== workflow.id)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Deletion failed"
      );
    } finally {
      setDeletingId(null);
    }
  }

  // DATE FORMAT
  function formatDate(date?: string) {
    if (!date) return "Recently";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Recently";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  const publishedCount = workflows.filter(
    (workflow) => workflow.isActive === true
  ).length;

  const draftCount = workflows.length - publishedCount;

  return (
    <main className="app-shell">
      {/* SIDEBAR */}
      <aside className="app-sidebar">
        <FlowAILogo href="/app" className="app-brand" />

        <nav className="app-nav">
          <Link href="/app" className="app-nav-item">
            <span className="nav-icon">
              <LayoutDashboard size={18} />
            </span>
            Overview
          </Link>

          <Link href="/workflows" className="app-nav-item active">
            <span className="nav-icon">
              <WorkflowIcon size={18} />
            </span>
            Workflows
          </Link>

          <Link href="/workflows/new" className="app-nav-item">
            <span className="nav-icon">
              <Plus size={18} />
            </span>
            Create workflow
          </Link>

          <Link href="/app/history" className="app-nav-item">
            <span className="nav-icon">
              <Activity size={18} />
            </span>
            Execution History
          </Link>
        </nav>

        <div className="app-sidebar-bottom">
          <div className="usage-card">
            <div className="usage-top">
              <span>YOUR WORKSPACE</span>
              <span>{workflows.length}</span>
            </div>

            <div className="usage-bar">
              <div
                style={{
                  width: `${
                    workflows.length
                      ? (publishedCount / workflows.length) * 100
                      : 0
                  }%`,
                }}
              />
            </div>

            <p>{publishedCount} published workflows</p>
          </div>

          <div className="user-profile">
            <div className="avatar">M</div>
            <div className="user-info">
              <strong>My workspace</strong>
              <span>FlowAI</span>
            </div>
            <span className="profile-more">···</span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <section className="app-main">
        <header className="app-topbar">
          <div className="workspace-title">
            <span className="workspace-dot" />
            Personal workspace
          </div>

          <div className="topbar-actions">
            <button
              className="icon-button"
              onClick={loadWorkflows}
              disabled={loading}
              aria-label="Refresh workflows"
            >
              <RefreshCw size={17} />
            </button>

            <Link
              href="/workflows/new"
              className="create-workflow-button"
            >
              <span>+</span>
              New workflow
            </Link>
          </div>
        </header>

        <div className="dashboard-content">
          {/* HEADER */}
          <header className="header">
            <div>
              <div className="eyebrow">
                WORKSPACE / AUTOMATION
              </div>

              <h1>My Workflows</h1>

              <p>
                Create, manage and monitor your automated workflows.
              </p>
            </div>

            <div className="headerActions">
              <button
                className="refreshButton"
                onClick={loadWorkflows}
                disabled={loading}
              >
                <RefreshCw size={16} />
                {loading ? "Refreshing..." : "Refresh"}
              </button>

              <Link
                href="/workflows/new"
                className="createButton"
              >
                <Plus size={17} />
                Create Workflow
              </Link>
            </div>
          </header>

          {/* ERROR */}
          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}

          {/* STATISTICS */}
          <section className="stats">
            <div className="statCard">
              <div>
                <span>Total Workflows</span>
                <h2>{workflows.length}</h2>
              </div>
              <WorkflowIcon size={23} />
            </div>

            <div className="statCard">
              <div>
                <span>Published</span>
                <h2>{publishedCount}</h2>
              </div>
              <Activity size={23} />
            </div>

            <div className="statCard">
              <div>
                <span>Drafts</span>
                <h2>{draftCount}</h2>
              </div>
              <Clock size={23} />
            </div>
          </section>

          {/* WORKFLOW SECTION */}
          <section>
            <div className="sectionHeading">
              <div>
                <h2>Your workflows</h2>
                <p>Manage all your saved automations.</p>
              </div>

              <span>{workflows.length} total</span>
            </div>

            {/* LOADING */}
            {loading && workflows.length === 0 && (
              <div className="empty">
                Loading your workflows...
              </div>
            )}

            {/* EMPTY STATE */}
            {!loading && workflows.length === 0 && !error && (
              <div className="empty">
                <WorkflowIcon size={36} />

                <h3>No workflows yet</h3>

                <p>
                  Create your first workflow and start automating tasks.
                </p>

                <Link
                  href="/workflows/new"
                  className="createButton"
                >
                  <Plus size={17} />
                  Create your first workflow
                </Link>
              </div>
            )}

            {/* WORKFLOW CARDS */}
            {workflows.length > 0 && (
              <div className="grid">
                {workflows.map((workflow) => (
                  <article className="card" key={workflow.id}>
                    <div className="cardTop">
                      <div className="workflowIcon">
                        <GitBranch size={21} />
                      </div>

                      <span
                        className={
                          workflow.isActive ? "published" : "draft"
                        }
                      >
                        {workflow.isActive ? "Published" : "Draft"}
                      </span>
                    </div>

                    <h3>
                      {workflow.name || "Untitled workflow"}
                    </h3>

                    <p>
                      {workflow.nodes?.length ?? 0} nodes
                      {" · "}
                      {workflow.edges?.length ?? 0} connections
                    </p>

                    <div className="cardFooter">
                      <span className="updated">
                        Updated {formatDate(workflow.updatedAt)}
                      </span>

                      <div className="headerActions">
                        <Link
                          href={`/workflows/new?id=${encodeURIComponent(
                            workflow.id
                          )}`}
                          className="pauseButton"
                        >
                          Edit
                          <ArrowRight size={14} />
                        </Link>

                        <button
                          className="pauseButton"
                          onClick={() =>
                            handleDeleteWorkflow(workflow)
                          }
                          disabled={
                            deletingId === workflow.id ||
                            updatingId === workflow.id
                          }
                          style={{
                            color: "#dc2626",
                            border: "1px solid #fecaca",
                            background: "#fff5f5",
                          }}
                        >
                          <Trash2 size={14} />
                          {deletingId === workflow.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>

                        <button
                          className={
                            workflow.isActive
                              ? "pauseButton"
                              : "publishButton"
                          }
                          onClick={() => togglePublish(workflow)}
                          disabled={
                            updatingId === workflow.id ||
                            deletingId === workflow.id
                          }
                        >
                          {updatingId === workflow.id
                            ? "Updating..."
                            : workflow.isActive
                            ? "Unpublish"
                            : "Publish"}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
