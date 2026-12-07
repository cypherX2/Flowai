"use client";

import Link from "next/link";

export default function Home() {
  return (
    <main className="flowai-page">
      {/* Animated background */}
      <div className="ambient ambient-purple" />
      <div className="ambient ambient-green" />
      <div className="ambient ambient-blue" />

      <div className="grid-background" />

      <div className="floating-dot dot-1" />
      <div className="floating-dot dot-2" />
      <div className="floating-dot dot-3" />
      <div className="floating-dot dot-4" />

      {/* Everything above the background */}
      <div className="content-layer">

        {/* NAVBAR */}
        <nav className="navbar">

          {/* Logo */}
          <Link href="/" className="logo">
            <div className="logo-mark">
              <div className="logo-shape logo-shape-top" />
              <div className="logo-shape logo-shape-bottom" />
            </div>

            <span className="logo-text">
              Flow<span>AI</span>
            </span>
          </Link>

          {/* Navigation */}
          <div className="nav-links">
            <a href="#product">Product</a>
            <a href="#how-it-works">How it works</a>
            <a href="#features">Features</a>
          </div>

          {/* Right side */}
          <div className="nav-actions">
            <Link href="/login" className="login-link">
              Log in
            </Link>

            <Link href="/signup" className="nav-button">
              Get started
            </Link>
          </div>
        </nav>

        {/* HERO */}
        <section className="hero" id="product">

          <div className="hero-badge">
            <span className="badge-dot" />
            Automate your work with AI
          </div>

          <h1>
            Your work.
            <br />
            <span>On autopilot.</span>
          </h1>

          <p className="hero-description">
            FlowAI lets you build powerful AI workflows that handle
            repetitive tasks automatically — without writing complicated code.
          </p>

          <div className="hero-buttons">
            <Link href="/signup" className="primary-button">
              Start building free
              <span>→</span>
            </Link>

            <a href="#how-it-works" className="secondary-button">
              See how it works
              <span>↗</span>
            </a>
          </div>

          {/* Workflow preview */}
          <div className="workflow-wrapper" id="how-it-works">

            <div className="workflow-glow" />

            <div className="workflow-card">

              {/* Browser-like top */}
              <div className="workflow-header">

                <div className="window-dots">
                  <span />
                  <span />
                  <span />
                </div>

                <div className="workflow-title">
                  <span className="status-dot" />
                  Inbox bestie
                </div>

                <div className="workflow-actions">
                  <span>Saved</span>

                  <button>
                    ▶ Test workflow
                  </button>
                </div>

              </div>

              {/* Workflow body */}
              <div className="workflow-body">

                {/* Sidebar */}
                <div className="workflow-sidebar">

                  <div className="mini-logo">
                    <div className="mini-logo-shape" />
                  </div>

                  <div className="sidebar-item active">
                    <span>▦</span>
                  </div>

                  <div className="sidebar-item">
                    <span>◫</span>
                  </div>

                  <div className="sidebar-item">
                    <span>⚙</span>
                  </div>

                </div>

                {/* Canvas */}
                <div className="workflow-canvas">

                  <div className="canvas-label">
                    WORKFLOW
                  </div>

                  {/* Connection line */}
                  <div className="connection connection-1" />
                  <div className="connection connection-2" />

                  {/* Nodes */}
                  <div className="workflow-node node-one">
                    <div className="node-icon email">
                      ✉
                    </div>

                    <div>
                      <strong>New email received</strong>
                      <small>Trigger</small>
                    </div>
                  </div>

                  <div className="workflow-node node-two">
                    <div className="node-icon ai">
                      ✦
                    </div>

                    <div>
                      <strong>Understand email</strong>
                      <small>AI analysis</small>
                    </div>
                  </div>

                  <div className="workflow-node node-three">
                    <div className="node-icon archive">
                      ✓
                    </div>

                    <div>
                      <strong>Archive quietly</strong>
                      <small>Action</small>
                    </div>
                  </div>

                  {/* Floating AI card */}
                  <div className="floating-ai-card">

                    <div className="ai-card-icon">
                      ✦
                    </div>

                    <div>
                      <span>AI is working</span>
                      <strong>Processing your workflow</strong>
                    </div>

                    <div className="pulse" />

                  </div>

                </div>

                {/* Config panel */}
                <div className="config-panel">

                  <div className="config-title">
                    Configuration
                  </div>

                  <div className="config-line" />
                  <div className="config-line short" />

                  <div className="config-box">
                    <span>AI model</span>
                    <strong>FlowAI Agent</strong>
                  </div>

                  <div className="config-box">
                    <span>Action</span>
                    <strong>Auto process</strong>
                  </div>

                </div>

              </div>

            </div>
          </div>

          {/* Trust text */}
          <div className="trust-section">
            <span>Built for people who want to</span>

            <div className="trust-items">
              <span>Work faster</span>
              <span>•</span>
              <span>Automate repetitive work</span>
              <span>•</span>
              <span>Focus on what matters</span>
            </div>
          </div>

        </section>

        {/* FEATURES */}
        <section className="features-section" id="features">

          <div className="section-heading">
            <div className="small-label">
              WHY FLOWAI
            </div>

            <h2>
              Let AI handle the
              <br />
              repetitive stuff.
            </h2>

            <p>
              Build workflows that connect your tools, understand your data,
              and take action automatically.
            </p>
          </div>

          <div className="feature-grid">

            <div className="feature-card">
              <div className="feature-icon purple">
                ✦
              </div>

              <h3>AI-powered</h3>

              <p>
                Let intelligent agents understand information and make
                decisions inside your workflows.
              </p>

              <div className="card-line" />
            </div>

            <div className="feature-card">
              <div className="feature-icon green">
                ↗
              </div>

              <h3>Automated</h3>

              <p>
                Turn repetitive tasks into automated workflows that run
                quietly in the background.
              </p>

              <div className="card-line" />
            </div>

            <div className="feature-card">
              <div className="feature-icon blue">
                ◈
              </div>

              <h3>Simple</h3>

              <p>
                Create powerful workflows visually without having to write
                complicated code.
              </p>

              <div className="card-line" />
            </div>

          </div>
        </section>

        {/* FINAL CTA */}
        <section className="final-cta">

          <div className="cta-glow" />

          <div className="cta-content">

            <div className="hero-badge">
              <span className="badge-dot" />
              Start automating
            </div>

            <h2>
              Your next workflow
              <br />
              <span>starts here.</span>
            </h2>

            <p>
              Build your first AI workflow in minutes.
            </p>

            <Link href="/signup" className="primary-button">
              Get started free
              <span>→</span>
            </Link>

          </div>

        </section>

        {/* FOOTER */}
        <footer className="footer">

          <div className="footer-logo">
            <div className="logo-mark small">
              <div className="logo-shape logo-shape-top" />
              <div className="logo-shape logo-shape-bottom" />
            </div>

            <span>
              Flow<span>AI</span>
            </span>
          </div>

          <p>
            © 2026 FlowAI. Automate the boring stuff.
          </p>

          <div className="footer-links">
            <a href="#">Privacy</a>
            <a href="#">Terms</a>
            <a href="#">Contact</a>
          </div>

        </footer>

      </div>
    </main>
  );
}