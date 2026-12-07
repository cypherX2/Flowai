
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Workflow,
  History,
  RefreshCw,
  CheckCircle2,
  XCircle,
  SkipForward,
  Copy,
  Clock3,
  AlertCircle,
} from "lucide-react";

import FlowAILogo from "@/components/FlowAILogo";
import "../../dashboard.css";

type HistoryRecord = {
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

type Filter =
  | "all"
  | "completed"
  | "failed"
  | "skipped"
  | "duplicate";

export default function HistoryPage() {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadHistory() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/workflows/history", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to retrieve execution history.");
      }

      const data = await response.json();

      if (!data.success || !Array.isArray(data.history)) {
        throw new Error("Invalid execution history response.");
      }

      setRecords(data.history);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  const counts = useMemo(
    () => ({
      all: records.length,
      completed: records.filter(
        (r) => r.status === "completed"
      ).length,
      failed: records.filter(
        (r) => r.status === "failed"
      ).length,
      skipped: records.filter(
        (r) => r.status === "skipped"
      ).length,
      duplicate: records.filter(
        (r) => r.status === "duplicate"
      ).length,
    }),
    [records]
  );

  const filteredRecords = useMemo(() => {
    return records.filter(
      (record) =>
        filter === "all" || record.status === filter
    );
  }, [records, filter]);

  function formatDate(date: string) {
    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Unknown date";
    }

    return parsed.toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function StatusIcon({
    status,
  }: {
    status: HistoryRecord["status"];
  }) {
    if (status === "completed") {
      return <CheckCircle2 size={15} />;
    }

    if (status === "failed") {
      return <XCircle size={15} />;
    }

    if (status === "duplicate") {
      return <Copy size={15} />;
    }

    return <SkipForward size={15} />;
  }

  return (
    <main className="app-shell">
      {/* SIDEBAR */}
      <aside className="app-sidebar">
        <FlowAILogo
          href="/app"
          className="app-brand"
        />

        <nav className="app-nav">
          <Link
            href="/app"
            className="app-nav-item"
          >
            <span className="nav-icon">
              <LayoutDashboard size={17} />
            </span>
            Overview
          </Link>

          <Link
            href="/workflows"
            className="app-nav-item"
          >
            <span className="nav-icon">
              <Workflow size={17} />
            </span>
            Workflows
          </Link>

          <Link
            href="/workflows/new"
            className="app-nav-item"
          >
            <span className="nav-icon">＋</span>
            Create workflow
          </Link>

          <Link
            href="/app/history"
            className="app-nav-item active"
          >
            <span className="nav-icon">
              <History size={17} />
            </span>
            Execution History
          </Link>
        </nav>

        <div className="app-sidebar-bottom">
          <button className="user-profile">
            <div className="avatar">M</div>

            <div className="user-info">
              <strong>Musaib</strong>
              <span>FlowAI workspace</span>
            </div>

            <span className="profile-more">···</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <section className="app-main">
        <header className="app-topbar">
          <div className="workspace-title">
            <span className="workspace-dot" />
            Personal workspace
          </div>
        </header>

        <div className="dashboard-content">
          <section style={{ padding: "48px 54px 70px" }}>
            {/* PAGE HEADER */}
            <div className="section-heading">
              <div>
                <span className="section-eyebrow">
                  WORKSPACE MONITORING
                </span>

                <h2>Execution History</h2>

                <p
                  style={{
                    color: "#888",
                    fontSize: 12,
                    marginTop: 8,
                  }}
                >
                  Monitor workflow executions and inspect their results.
                </p>
              </div>

              <button
                onClick={loadHistory}
                className="secondary-action"
                disabled={loading}
              >
                <RefreshCw size={14} />
                &nbsp; Refresh
              </button>
            </div>

            {/* SUMMARY */}
            <div
              className="metrics-strip"
              style={{
                marginTop: 30,
                border: "1px solid #e5e5e3",
              }}
            >
              <div className="metric">
                <span>TOTAL EXECUTIONS</span>
                <strong>{counts.all}</strong>
                <small>Recorded executions</small>
              </div>

              <div className="metric">
                <span>COMPLETED</span>
                <strong>{counts.completed}</strong>
                <small>Successful workflows</small>
              </div>

              <div className="metric">
                <span>FAILED</span>
                <strong>{counts.failed}</strong>
                <small>Execution errors</small>
              </div>

              <div className="metric">
                <span>SKIPPED</span>
                <strong>{counts.skipped}</strong>
                <small>Did not execute</small>
              </div>
            </div>

            {/* FILTERS */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 9,
                marginTop: 35,
                marginBottom: 20,
              }}
            >
              {(
                [
                  "all",
                  "completed",
                  "failed",
                  "skipped",
                  "duplicate",
                ] as Filter[]
              ).map((item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  style={{
                    padding: "10px 16px",
                    borderRadius: 9,
                    border: "1px solid #e5e5e3",
                    background:
                      filter === item ? "#211d3d" : "#fff",
                    color:
                      filter === item ? "#fff" : "#666",
                    fontSize: 11,
                    fontWeight: 650,
                    cursor: "pointer",
                    textTransform: "capitalize",
                  }}
                >
                  {item} ({counts[item]})
                </button>
              ))}
            </div>

            {/* HISTORY TABLE */}
            <div
              style={{
                background: "#fff",
                border: "1px solid #e5e5e3",
                borderRadius: 14,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "19px 22px",
                  borderBottom: "1px solid #eee",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Recent executions
              </div>

              {loading ? (
                <div
                  style={{
                    padding: 45,
                    textAlign: "center",
                    color: "#888",
                  }}
                >
                  <RefreshCw size={22} />
                  <p>Loading execution history...</p>
                </div>
              ) : error ? (
                <div
                  style={{
                    padding: 35,
                    textAlign: "center",
                    color: "#c44",
                  }}
                >
                  <AlertCircle size={24} />
                  <p>{error}</p>
                  <button onClick={loadHistory}>
                    Try again
                  </button>
                </div>
              ) : filteredRecords.length === 0 ? (
                <div
                  style={{
                    padding: 55,
                    textAlign: "center",
                    color: "#999",
                  }}
                >
                  <Clock3 size={28} />

                  <h3
                    style={{
                      color: "#333",
                      marginTop: 12,
                    }}
                  >
                    No executions found
                  </h3>

                  <p
                    style={{
                      fontSize: 11,
                      marginTop: 6,
                    }}
                  >
                    {filter === "all"
                      ? "Your workflow execution records will appear here."
                      : `No ${filter} executions have been recorded.`}
                  </p>
                </div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      textAlign: "left",
                      minWidth: 650,
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          background: "#fafafa",
                          color: "#999",
                          fontSize: 9,
                        }}
                      >
                        <th style={{ padding: 16 }}>WORKFLOW</th>
                        <th style={{ padding: 16 }}>EMAIL</th>
                        <th style={{ padding: 16 }}>STATUS</th>
                        <th style={{ padding: 16 }}>DATE</th>
                        <th style={{ padding: 16 }}>DETAILS</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredRecords.map((record) => (
                        <tr
                          key={record.id}
                          style={{
                            borderTop: "1px solid #eee",
                            fontSize: 11,
                          }}
                        >
                          <td
                            style={{
                              padding: 16,
                              fontWeight: 650,
                            }}
                          >
                            {record.workflowName}
                          </td>

                          <td
                            style={{
                              padding: 16,
                              color: "#777",
                              maxWidth: 220,
                            }}
                          >
                            {record.emailSubject ||
                              "Manual execution"}
                          </td>

                          <td style={{ padding: 16 }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                                padding: "6px 9px",
                                borderRadius: 20,
                                fontSize: 9,
                                fontWeight: 700,
                                textTransform: "capitalize",
                                background:
                                  record.status === "completed"
                                    ? "#e8f8ef"
                                    : record.status === "failed"
                                      ? "#fff0ef"
                                      : record.status === "duplicate"
                                        ? "#f0edff"
                                        : "#f1f1ef",
                                color:
                                  record.status === "completed"
                                    ? "#299b62"
                                    : record.status === "failed"
                                      ? "#d44"
                                      : record.status === "duplicate"
                                        ? "#7564e9"
                                        : "#777",
                              }}
                            >
                              <StatusIcon status={record.status} />
                              {record.status}
                            </span>
                          </td>

                          <td
                            style={{
                              padding: 16,
                              color: "#888",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {formatDate(record.completedAt)}
                          </td>

                          <td
                            style={{
                              padding: 16,
                              color: "#888",
                              maxWidth: 230,
                            }}
                          >
                            {record.error ||
                              record.reason ||
                              "No additional details"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <p
              style={{
                marginTop: 14,
                color: "#aaa",
                fontSize: 10,
                textAlign: "right",
              }}
            >
              Showing {filteredRecords.length} of {records.length} records
            </p>
          </section>
        </div>
      </section>
    </main>
  );
}
