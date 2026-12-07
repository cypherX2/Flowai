
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import "../dashboard.css";
import FlowAILogo from "@/components/FlowAILogo";
import { createClient } from "@/app/lib/supabase/client";

type Workflow = {
  id: string;
  name?: string;
  description?: string;
  nodes?: Array<{ id?: string; type?: string; data?: Record<string, any> }>;
  edges?: Array<{ id?: string; source?: string; target?: string }>;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

type HistoryRecord = {
  id?: string;
  workflowId?: string;
  workflowName?: string;
  emailSubject?: string;
  status: "completed" | "failed" | "skipped" | "duplicate" | string;
  reason?: string;
  error?: string;
  startedAt?: string;
  completedAt?: string;
};

function formatRelativeDate(value?: string, currentTime = 0) {
  if (!value) return "No runs yet";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Recently";

  if (!currentTime) {
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
  }

  const seconds = Math.max(
    0,
    Math.floor((currentTime - date.getTime()) / 1000)
  );

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

function nodeLabel(node: NonNullable<Workflow["nodes"]>[number]) {
  const data = node?.data ?? {};
  return data.title || data.label || node.type || "Step";
}

export default function AppDashboard() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentTime, setCurrentTime] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);

  // Supabase logout
  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setError("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) {
        setError(error.message);
        setLoggingOut(false);
        return;
      }

      window.location.href = "/login";
    } catch {
      setError("Could not log out. Please try again.");
      setLoggingOut(false);
    }
  }

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [workflowResponse, historyResponse] = await Promise.all([
        fetch("/api/workflows", { cache: "no-store" }),
        fetch("/api/workflows/history", { cache: "no-store" }),
      ]);

      const [workflowResult, historyResult] = await Promise.all([
        workflowResponse.json(),
        historyResponse.json(),
      ]);

      if (!workflowResponse.ok) {
        throw new Error(
          workflowResult.error || "Could not load workflows"
        );
      }

      if (!historyResponse.ok) {
        throw new Error(
          historyResult.error || "Could not load execution history"
        );
      }

      const savedWorkflows = Array.isArray(workflowResult)
        ? workflowResult
        : workflowResult.workflows ?? [];

      const savedHistory = Array.isArray(historyResult)
        ? historyResult
        : historyResult.history ?? [];

      setWorkflows(savedWorkflows);
      setHistory(savedHistory);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load dashboard data"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    setCurrentTime(Date.now());
  }, []);

  const stats = useMemo(() => {
    const completed = history.filter(
      (item) => item.status === "completed"
    ).length;

    const failed = history.filter(
      (item) => item.status === "failed"
    ).length;

    const counted = completed + failed;

    return {
      total: workflows.length,
      active: workflows.filter((item) => item.isActive === true).length,
      runs: history.length,
      completed,
      failed,
      successRate: counted
        ? `${((completed / counted) * 100).toFixed(1)}%`
        : "—",
    };
  }, [workflows, history]);

  const recentHistory = useMemo(
    () => history.slice(0, 4),
    [history]
  );

  const recentWorkflows = useMemo(
    () => workflows.slice(0, 3),
    [workflows]
  );

  const monthlyRuns = useMemo(() => {
    if (!currentTime) return 0;

    const now = new Date(currentTime);

    return history.filter((item) => {
      const date = new Date(
        item.startedAt || item.completedAt || ""
      );

      return (
        !Number.isNaN(date.getTime()) &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      );
    }).length;
  }, [history, currentTime]);

  return (
    <main className="app-shell">
      <aside className="app-sidebar">
        <FlowAILogo href="/app" className="app-brand" />

        <nav className="app-nav">
          <Link href="/app" className="app-nav-item active">
            <span className="nav-icon">⌂</span>
            Overview
          </Link>

          <Link href="/workflows" className="app-nav-item">
            <span className="nav-icon">◇</span>
            Workflows
          </Link>

          <Link href="/workflows/new" className="app-nav-item">
            <span className="nav-icon">＋</span>
            Create workflow
          </Link>

          <Link href="/app/history" className="app-nav-item">
            <span className="nav-icon">◷</span>
            Execution History
          </Link>
        </nav>

        <div className="app-sidebar-bottom">
          <div className="usage-card">
            <div className="usage-top">
              <span>RUNS THIS MONTH</span>
              <span>{monthlyRuns}</span>
            </div>

            <div className="usage-bar">
              <div
                style={{
                  width: `${Math.min(monthlyRuns, 500) / 5}%`,
                }}
              />
            </div>

            <p>{monthlyRuns} recorded runs this month</p>
          </div>

          <div className="user-profile">
            <div className="avatar">M</div>

            <div className="user-info">
              <strong>My workspace</strong>
              <span>FlowAI</span>
            </div>

            <button
              type="button"
              className="profile-more"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Log out"
              aria-label="Log out"
            >
              {loggingOut ? "..." : "↪"}
            </button>
          </div>
        </div>
      </aside>

      <section className="app-main">
        <header className="app-topbar">
          <div className="workspace-title">
            <span className="workspace-dot" />
            Personal workspace
          </div>

          <div className="topbar-actions">
            <button
              className="icon-button"
              onClick={loadDashboard}
              disabled={loading}
              aria-label="Refresh dashboard"
            >
              ↻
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
          <section className="command-hero">
            <div className="hero-copy">
              <div className="hero-kicker">
                <span />
                WORKSPACE OVERVIEW
              </div>

              <h1>
                Make your workflow
                <br />
                <em>do the work.</em>
              </h1>

              <p>
                Connect your tools, give AI a job, and let FlowAI handle
                the repetitive parts.
              </p>

              <div className="hero-actions">
                <Link href="/workflows/new" className="primary-action">
                  Build a workflow <span>→</span>
                </Link>

                <Link href="/workflows" className="secondary-action">
                  Manage workflows
                </Link>
              </div>
            </div>

            <div className="hero-visual">
              <div className="visual-label">
                WORKFLOW EXAMPLE
                <span>
                  <i />
                  FlowAI
                </span>
              </div>

              <div className="visual-flow">
                <div className="visual-node">
                  <div className="node-icon gmail">✉</div>
                  <div>
                    <strong>New email</strong>
                    <span>Gmail trigger</span>
                  </div>
                </div>

                <div className="flow-line">
                  <span />
                </div>

                <div className="visual-node">
                  <div className="node-icon ai">✦</div>
                  <div>
                    <strong>Analyze</strong>
                    <span>AI Agent</span>
                  </div>
                </div>

                <div className="flow-line">
                  <span />
                </div>

                <div className="visual-node">
                  <div className="node-icon whatsapp">↗</div>
                  <div>
                    <strong>Notify</strong>
                    <span>Telegram action</span>
                  </div>
                </div>
              </div>

              <div className="visual-footer">
                <span>{stats.active} published workflows</span>
                <span>{stats.runs} recorded runs</span>
              </div>
            </div>
          </section>

          {error && (
            <div className="error" role="alert">
              {error}
              <button onClick={loadDashboard}>Try again</button>
            </div>
          )}

          <section className="metrics-strip">
            <div className="metric">
              <span>ACTIVE WORKFLOWS</span>
              <strong>{loading ? "—" : stats.active}</strong>
              <small>Currently published</small>
            </div>

            <div className="metric">
              <span>TOTAL WORKFLOWS</span>
              <strong>{loading ? "—" : stats.total}</strong>
              <small>Saved in your workspace</small>
            </div>

            <div className="metric">
              <span>RECORDED RUNS</span>
              <strong>{loading ? "—" : stats.runs}</strong>
              <small>
                {stats.completed} completed · {stats.failed} failed
              </small>
            </div>

            <div className="metric">
              <span>SUCCESS RATE</span>
              <strong>{loading ? "—" : stats.successRate}</strong>
              <small>Completed vs failed runs</small>
            </div>
          </section>

          <section className="workflow-section">
            <div className="section-heading">
              <div>
                <span className="section-eyebrow">AUTOMATIONS</span>
                <h2>Your workflows</h2>
              </div>

              <Link href="/workflows">
                See all workflows →
              </Link>
            </div>

            <div className="workflow-grid">
              {loading && workflows.length === 0 && (
                <div className="empty">Loading workflows...</div>
              )}

              {!loading && workflows.length === 0 && (
                <div className="empty">
                  No workflows yet. Create your first automation to get
                  started.
                </div>
              )}

              {recentWorkflows.map((workflow, index) => {
                const nodes = workflow.nodes ?? [];

                const workflowHistory = history.filter(
                  (item) => item.workflowId === workflow.id
                );

                const lastRun = workflowHistory[0];

                const labels = nodes
                  .slice(0, 3)
                  .map((node) => nodeLabel(node));

                return (
                  <Link
                    href={`/workflows/new?id=${encodeURIComponent(
                      workflow.id
                    )}`}
                    className="workflow-card"
                    key={workflow.id}
                  >
                    <div className="workflow-card-top">
                      <span
                        className={`workflow-accent ${
                          ["purple", "green", "blue"][index]
                        }`}
                      />

                      <span
                        className={`workflow-live ${
                          workflow.isActive ? "is-live" : "is-draft"
                        }`}
                      >
                        {workflow.isActive ? "Published" : "Draft"}
                      </span>

                      <span className="workflow-more">···</span>
                    </div>

                    <h3>{workflow.name || "Untitled workflow"}</h3>

                    <p>
                      {workflow.description ||
                        `${nodes.length} nodes · ${
                          (workflow.edges ?? []).length
                        } connections`}
                    </p>

                    <div className="mini-flow">
                      {labels.length ? (
                        labels.map((label, nodeIndex) => (
                          <div
                            className="mini-flow-item"
                            key={`${workflow.id}-${nodeIndex}`}
                          >
                            <span>
                              {nodeIndex === 1
                                ? "✦"
                                : nodeIndex === 0
                                  ? "○"
                                  : "→"}
                            </span>

                            {label}

                            {nodeIndex < labels.length - 1 && <i />}
                          </div>
                        ))
                      ) : (
                        <span>No nodes configured</span>
                      )}
                    </div>

                    <div className="workflow-card-footer">
                      <span>
                        <strong>{workflowHistory.length}</strong> runs
                      </span>

                      <span>
                        {formatRelativeDate(
                          lastRun?.completedAt ||
                            lastRun?.startedAt ||
                            workflow.updatedAt,
                          currentTime
                        )}
                      </span>
                    </div>
                  </Link>
                );
              })}

              <Link
                href="/workflows/new"
                className="new-workflow-card"
              >
                <div className="new-workflow-plus">+</div>
                <strong>Build something new</strong>
                <span>Start with an empty canvas</span>
              </Link>
            </div>
          </section>

          <section className="bottom-grid">
            <div className="activity-panel">
              <div className="section-heading compact">
                <div>
                  <span className="section-eyebrow">ACTIVITY</span>
                  <h2>What happened</h2>
                </div>

                <Link href="/app/history">View all →</Link>
              </div>

              <div className="timeline">
                {loading && recentHistory.length === 0 && (
                  <p>Loading activity...</p>
                )}

                {!loading && recentHistory.length === 0 && (
                  <p>No execution activity recorded yet.</p>
                )}

                {recentHistory.map((item, index) => {
                  const successful = item.status === "completed";
                  const failed = item.status === "failed";

                  return (
                    <div
                      className="timeline-item"
                      key={
                        item.id ||
                        `${item.workflowId}-${item.startedAt}-${index}`
                      }
                    >
                      <div
                        className={`timeline-marker ${
                          successful ? "success" : failed ? "edit" : ""
                        }`}
                      >
                        {successful ? "✓" : failed ? "!" : "·"}
                      </div>

                      <div>
                        <strong>
                          {item.workflowName || "Workflow execution"}
                        </strong>

                        <p>
                          {successful
                            ? "Workflow completed successfully"
                            : failed
                              ? item.error || "Workflow failed"
                              : item.reason || item.status}
                        </p>
                      </div>

                      <time>
                        {formatRelativeDate(
                          item.completedAt || item.startedAt,
                          currentTime
                        )}
                      </time>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="insight-panel">
              <div className="section-eyebrow">WORKSPACE</div>

              <h2>
                Your automation
                <br />
                at a glance.
              </h2>

              <p>
                Your workspace has {stats.active} published workflows
                and {stats.runs} recorded execution events.
              </p>

              <div className="big-progress">
                <div className="progress-circle">
                  <div>
                    <strong>{stats.successRate}</strong>
                    <span>success</span>
                  </div>
                </div>

                <div className="progress-copy">
                  <strong>
                    {stats.completed} / {stats.runs}
                  </strong>

                  <span>completed execution records</span>

                  <div className="usage-bar large">
                    <div
                      style={{
                        width: `${
                          stats.runs
                            ? (stats.completed / stats.runs) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <Link href="/app/history">
                View execution history →
              </Link>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
