
import { useEffect, useState } from "react";
import "./App.css";

import Login from "./pages/Login";
import Drivers from "./pages/Drivers";

import type { LoginResponse } from "./services/auth";

import {
  getLatestMonitoring,
  type MonitoringData,
} from "./services/monitoring";

function App() {
  const [activePage, setActivePage] = useState("Overview");

  const [loggedInUser, setLoggedInUser] =
    useState<LoginResponse["user"] | null>(null);

  const [monitoring, setMonitoring] =
    useState<MonitoringData | null>(null);

  const [aiConnected, setAiConnected] = useState(false);
  const [monitoringError, setMonitoringError] = useState("");

  // Login and save JWT token
  function handleLogin(response: LoginResponse) {
    sessionStorage.setItem("token", response.token);
    setLoggedInUser(response.user);
    setActivePage("Overview");
  }

  // Fetch AI monitoring data every 2 seconds
  useEffect(() => {
    if (!loggedInUser) return;

    let isActive = true;

    async function fetchMonitoring() {
      try {
        const data = await getLatestMonitoring();

        if (isActive) {
          setMonitoring(data);
          setAiConnected(true);
          setMonitoringError("");
        }
      } catch (error) {
        if (isActive) {
          setAiConnected(false);
          setMonitoringError(
            error instanceof Error
              ? error.message
              : "Unable to connect to AI service"
          );
        }
      }
    }

    fetchMonitoring();

    const interval = window.setInterval(fetchMonitoring, 2000);

    return () => {
      isActive = false;
      window.clearInterval(interval);
    };
  }, [loggedInUser]);

  // Show login page
  if (!loggedInUser) {
    return <Login onLogin={handleLogin} />;
  }

  // Sidebar navigation
  const allNavigation = [
    { name: "Overview", icon: "▦" },
    { name: "Live Monitoring", icon: "◉" },
    { name: "Drivers", icon: "♙" },
    { name: "Vehicles", icon: "▣" },
    { name: "Monitoring History", icon: "◷" },
    { name: "Alerts", icon: "⚑" },
  ];

  // Drivers management is an admin-only page
  const navigation = allNavigation.filter(
    (item) =>
      item.name !== "Drivers" || loggedInUser.role === "admin"
  );

 const isMonitoringRunning =
  aiConnected && monitoring?.status === "running";

  const drowsinessStatus = monitoring?.face_detected
    ? monitoring.drowsiness
      ? "Drowsiness Detected"
      : "Normal"
    : "Waiting for face";

  const distractionStatus = monitoring?.face_detected
    ? monitoring.distraction
      ? "Distraction Detected"
      : "Normal"
    : "Waiting for face";

  const emotionStatus = monitoring?.emotion
    ? `${monitoring.emotion.emotion} (${monitoring.emotion.confidence.toFixed(1)}%)`
    : "Waiting";

  // Dashboard content
  function renderDashboard() {
    if (activePage === "Drivers") {
      return <Drivers />;
    }

    if (
      activePage !== "Overview" &&
      activePage !== "Live Monitoring"
    ) {
      return (
        <div className="panel" style={{ padding: "30px", marginTop: "20px" }}>
          <h2>{activePage}</h2>
          <p style={{ color: "#91a0b7" }}>
            This module is under development. It will be connected to the
            backend APIs in the next development step.
          </p>
        </div>
      );
    }

    return (
      <>
        <section className="welcome">
          <div>
           <h2>Welcome back, {loggedInUser?.name || "User"} 👋</h2>
            <p>Here's what's happening with your fleet today.</p>
          </div>

          <div className="date-chip">
            ◷ &nbsp; Monitoring Dashboard
          </div>
        </section>

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <span>Total Drivers</span>
              <span className="stat-icon blue">♙</span>
            </div>
            <h2>--</h2>
            <small>Registered drivers</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Active Vehicles</span>
              <span className="stat-icon purple">▣</span>
            </div>
            <h2>--</h2>
            <small>Registered vehicles</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Safety Alerts</span>
              <span className="stat-icon orange">⚑</span>
            </div>
            <h2>--</h2>
            <small>Recorded alerts</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>AI Monitoring</span>
              <span className="stat-icon green">◉</span>
            </div>
            <h2 className="online-text">
              {aiConnected ? "Online" : "Offline"}
            </h2>
            <small>AI service status</small>
          </div>
        </section>

        <section className="content-grid">
          <div className="panel monitoring-panel">
            <div className="panel-heading">
              <div>
                <h3>Live Driver Monitoring</h3>
                <p>Real-time AI detection overview</p>
              </div>

              <span className="monitoring-badge">
                <span className="status-dot"></span>
                {isMonitoringRunning ? "MONITORING" : "WAITING"}
              </span>
            </div>

            <div className="camera-placeholder">
              <div className="camera-symbol">◎</div>

              <h3>
                {monitoring?.face_detected
                  ? "Driver Face Detected"
                  : "Camera Monitoring"}
              </h3>

              <p>
                {monitoring?.face_detected
                  ? "AI face and eye tracking is active"
                  : "Waiting for camera detection"}
              </p>

              <span className="camera-caption">
                {monitoring?.timestamp
                  ? `LAST UPDATE: ${new Date(
                      monitoring.timestamp
                    ).toLocaleTimeString()}`
                  : "WAITING FOR MONITORING DATA"}
              </span>
            </div>

            {monitoringError && (
              <p className="login-error">{monitoringError}</p>
            )}

            <div className="detection-grid">
              <div className="detection-item">
                <span>◉</span>
                <div>
                  <small>Drowsiness</small>
                  <strong>{drowsinessStatus}</strong>
                </div>
              </div>

              <div className="detection-item">
                <span>⌖</span>
                <div>
                  <small>Distraction</small>
                  <strong>{distractionStatus}</strong>
                </div>
              </div>

              <div className="detection-item">
                <span>☺</span>
                <div>
                  <small>Emotion</small>
                  <strong>{emotionStatus}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="right-column">
            <div className="panel safety-panel">
              <div className="panel-heading">
                <div>
                  <h3>Safety Overview</h3>
                  <p>Driver safety summary</p>
                </div>

                <span className="stat-icon green">✚</span>
              </div>

              <div className="safety-empty">
                <div>◌</div>
                <strong>No data available yet</strong>
                <p>Monitoring statistics will appear here.</p>
              </div>
            </div>

            <div className="panel activity-panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent Activity</h3>
                  <p>Latest system events</p>
                </div>

                <span className="activity-icon">◷</span>
              </div>

              <div className="activity-empty">
                <span>◷</span>
                <p>No recent activity</p>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">⌁</div>
          <div>
            <h2>DriveSafe</h2>
            <span>AI MONITORING SYSTEM</span>
          </div>
        </div>

        <div className="nav-label">MAIN MENU</div>

        <nav>
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => setActivePage(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status">
            <span className="status-dot"></span>
            <div>
              <strong>
                {aiConnected ? "System Online" : "AI Disconnected"}
              </strong>
              <small>
                {aiConnected
                  ? "AI service connected"
                  : "Waiting for AI service"}
              </small>
            </div>
          </div>

          <div className="profile">
            <div className="avatar">
              {loggedInUser.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{loggedInUser.name}</strong>
              <small>{loggedInUser.role}</small>
            </div>
            <span>⌄</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">
              Dashboard / {activePage}
            </span>
            <h1>{activePage}</h1>
          </div>

          <div className="topbar-right">
            <span className="live-indicator">
              <span className="status-dot"></span>
              LIVE SYSTEM
            </span>

            <button className="notification">♧</button>

            <div className="top-avatar">
              {loggedInUser.name.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {renderDashboard()}

        <footer>
          <span>DriveSafe AI Monitoring System</span>
          <span>Frontend Development · Version 1.0</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
